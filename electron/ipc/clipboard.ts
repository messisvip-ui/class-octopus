import { ipcMain, clipboard } from 'electron'
import { getDatabase } from './database'

export function registerClipboardHandlers(): void {
  ipcMain.handle('clipboard:readText', () => {
    return clipboard.readText()
  })

  ipcMain.handle('clipboard:parseStudentList', (_event, text: string) => {
    return parseStudentList(text)
  })
}

interface ParsedStudent {
  student_id: string
  name: string
  isValid: boolean
  error?: string
}

function parseStudentList(text: string): {
  students: ParsedStudent[]
  total: number
  valid: number
  errors: string[]
} {
  const lines = text.trim().split(/\r?\n/).filter(line => line.trim())
  const students: ParsedStudent[] = []
  const errors: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()

    let parts: string[]
    if (line.includes('\t')) {
      parts = line.split('\t')
    } else if (line.includes(',')) {
      parts = line.split(',')
    } else {
      parts = line.split(/\s+/)
    }

    parts = parts.map(p => p.trim()).filter(p => p.length > 0)

    if (parts.length < 2) {
      students.push({
        student_id: '',
        name: line,
        isValid: false,
        error: `第 ${i + 1} 行格式不正确，需要学号+姓名`,
      })
      errors.push(`第 ${i + 1} 行: "${line}" 格式不正确`)
      continue
    }

    const student_id = parts[0].replace(/['"`]/g, '').trim()
    const name = parts.slice(1).join('').replace(/['"`]/g, '').trim()

    if (!student_id || !name) {
      students.push({
        student_id: student_id || '',
        name: name || '',
        isValid: false,
        error: `第 ${i + 1} 行学号或姓名为空`,
      })
      errors.push(`第 ${i + 1} 行学号或姓名为空`)
      continue
    }

    students.push({ student_id, name, isValid: true })
  }

  return {
    students,
    total: students.length,
    valid: students.filter(s => s.isValid).length,
    errors,
  }
}

// Save parsed students to database
export function saveStudentList(students: { student_id: string; name: string }[]): {
  inserted: number
  skipped: number
  errors: string[]
} {
  const database = getDatabase()
  let inserted = 0
  let skipped = 0
  const errors: string[] = []

  for (const student of students) {
    try {
      database.run(
        'INSERT OR REPLACE INTO students (student_id, name) VALUES (?, ?)',
        [student.student_id, student.name]
      )
      const changes = database.getRowsModified()
      if (changes > 0) {
        inserted++
      } else {
        skipped++
      }
    } catch (e) {
      errors.push(`导入 ${student.name}(${student.student_id}) 失败: ${e}`)
      skipped++
    }
  }

  return { inserted, skipped, errors }
}
