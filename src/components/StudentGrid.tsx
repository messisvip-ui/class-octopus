import { useEffect } from 'react'
import { useStudentStore } from '../stores/studentStore'
import LocalImg from './LocalImg'

const AVATAR_COLORS = [
  'bg-pet-coral', 'bg-pet-mint', 'bg-pet-sky', 'bg-pet-lavender',
  'bg-pet-sage', 'bg-state-warning', 'bg-pet-peach',
  'bg-pink-500', 'bg-teal-500', 'bg-indigo-500',
]

function getAvatarColor(id: number): string {
  return AVATAR_COLORS[id % AVATAR_COLORS.length]
}

export default function StudentGrid() {
  const students = useStudentStore(s => s.students)
  const selectedIds = useStudentStore(s => s.selectedIds)
  const isLoading = useStudentStore(s => s.isLoading)
  const loadStudents = useStudentStore(s => s.loadStudents)
  const toggleSelect = useStudentStore(s => s.toggleSelect)
  const selectAll = useStudentStore(s => s.selectAll)
  const selectByGroup = useStudentStore(s => s.selectByGroup)
  const clearSelection = useStudentStore(s => s.clearSelection)
  const deleteSelected = useStudentStore(s => s.deleteSelected)

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-16 w-16 animate-bounce-soft rounded-full bg-pet-mint/35" />
        <p className="ml-3 text-sm font-semibold text-pet-ink/60">加载学生列表...</p>
      </div>
    )
  }

  if (students.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-pet-ink/45">
        <div className="mb-3 rounded-full bg-pet-sky/20 px-5 py-4 text-4xl">📋</div>
        <p className="text-base font-bold text-pet-ink/70">暂无学生数据</p>
        <p className="mt-1 text-sm">请在设置中导入学生名单</p>
      </div>
    )
  }

  const groups = Array.from(new Set(students.map(s => s.group_name || '未分组'))).sort()

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between border-b border-pet-line/80 bg-white/70 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-pet-sage">ROSTER</div>
          <div className="mt-0.5 text-lg font-bold text-pet-ink">
            学生名单
            <span className="ml-2 text-sm font-semibold text-pet-ink/45">{students.length} 人</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={selectAll}
            className="touch-btn min-h-[44px] min-w-[72px] bg-white px-3 py-2 text-sm font-bold text-pet-ink shadow-card hover:bg-pet-mint/25"
          >
            全选
          </button>
          {selectedIds.length > 0 && (
            <>
              <button
                onClick={clearSelection}
                className="touch-btn min-h-[44px] min-w-[72px] bg-pet-line/55 px-3 py-2 text-sm font-bold text-pet-ink hover:bg-pet-line"
              >
                取消
              </button>
              <button
                onClick={async () => {
                  if (confirm(`确定删除选中的 ${selectedIds.length} 名学生吗？此操作不可撤销。`)) {
                    await deleteSelected()
                  }
                }}
                className="touch-btn min-h-[44px] min-w-[72px] bg-state-danger/10 px-3 py-2 text-sm font-bold text-state-danger hover:bg-state-danger/20"
              >
                删除
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between border-b border-pet-line/60 bg-pet-paper/65 px-4 py-2">
        <span className="text-sm font-semibold text-pet-ink/55">当前选择</span>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${
          selectedIds.length > 0 ? 'bg-pet-coral text-white' : 'bg-white text-pet-ink/45'
        }`}>
          {selectedIds.length}
        </span>
      </div>

      <div className="flex shrink-0 gap-2 overflow-x-auto border-b border-pet-line/60 bg-white/55 px-3 py-2 touch-scroll">
        {groups.map(group => (
          <button
            key={group}
            onClick={() => selectByGroup(group === '未分组' ? '' : group)}
            className="min-h-[38px] shrink-0 rounded-full bg-white px-3 text-xs font-bold text-pet-ink shadow-card active:scale-95"
          >
            {group} · {students.filter(s => (s.group_name || '未分组') === group).length}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 touch-scroll">
        <div
          className="grid gap-2.5 pb-4"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(82px, 1fr))' }}
        >
          {students.map(student => {
            const isSelected = selectedIds.includes(student.id)
            const colorClass = getAvatarColor(student.id)
            const initials = student.name.slice(-2) || student.name

            return (
              <button
                key={student.id}
                onClick={() => toggleSelect(student.id)}
                onContextMenu={async (e) => {
                  e.preventDefault()
                  const input = document.createElement('input')
                  input.type = 'file'
                  input.accept = 'image/*'
                  input.onchange = async (ev) => {
                    const file = (ev.target as HTMLInputElement).files?.[0]
                    if (!file) return
                    await useStudentStore.getState().updateStudentAvatar(student.id, file.path)
                  }
                  input.click()
                }}
                aria-pressed={isSelected}
                className={`
                  relative flex min-h-[112px] flex-col items-center justify-center gap-1.5 border p-2 text-center transition-all duration-200
                  active:scale-95
                  ${isSelected
                    ? 'border-pet-coral bg-pet-pink/70 shadow-soft'
                    : 'border-pet-line/85 bg-white/85 shadow-card hover:border-pet-mint hover:bg-white'
                  }
                `}
                style={{ borderRadius: 8 }}
              >
                {isSelected && (
                  <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-pet-coral text-xs font-bold text-white">
                    ✓
                  </span>
                )}
                {student.avatar_path ? (
                  <LocalImg
                    filePath={student.avatar_path}
                    className={`student-avatar object-cover ${isSelected ? 'ring-2 ring-white' : ''}`}
                    style={{ background: 'transparent' }}
                    fallback={
                      <div className={`student-avatar ${colorClass} ${isSelected ? 'ring-2 ring-white' : ''}`}>
                        {initials}
                      </div>
                    }
                  />
                ) : (
                  <div className={`student-avatar ${colorClass} ${isSelected ? 'ring-2 ring-white' : ''}`}>
                    {initials}
                  </div>
                )}
                <span className="w-full truncate text-sm font-bold leading-tight text-pet-ink">
                  {student.name}
                </span>
                <span className={`min-h-[18px] text-xs font-bold ${
                  student.total_points > 0 ? 'text-state-success' : student.total_points < 0 ? 'text-state-danger' : 'text-pet-ink/28'
                }`}>
                  {student.total_points === 0 ? '0' : `${student.total_points > 0 ? '+' : ''}${student.total_points}`}
                </span>
                {student.group_name && (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-pet-ink/70 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    {student.group_name}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
