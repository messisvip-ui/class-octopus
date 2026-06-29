// AI service for Class OCPet
// Dual mode: Mock (offline, preset cute messages) + DeepSeek API (online)

const MOCK_MESSAGES = {
  positive: [
    '太棒啦！同学们真厉害！🎉', '好开心呀～又收到能量了！✨', '你们真是我的骄傲！💖',
    '嘻嘻，感觉我又变强了呢～', '哇！谢谢大家！好有爱！🌟', '小朋友们真乖！本神兽好感动！🥰',
    '呜呜...太幸福了，想哭！😭💕', '今天也是充满正能量的一天呢～☀️', '耶！离进化又近了一步！🐾',
    '大家都好棒！老师也辛苦了！🌸', '嘿嘿～谁给我喂了好吃的呀？🍎', '全班最棒！不接受反驳！💪✨',
    '看到大家这么努力，我好骄傲！🦸', '今天也是甜甜的一天！🍬', '团结就是力量！加油加油！🔥',
    '哇塞！你们是我的超级英雄！🦸‍♀️', '好样的！继续保持！💯', '每次加分我都开心到飞起！🚀',
    '你们让我相信世界真美好！🌈', '赞赞赞！重要的事情说三遍！👍👍👍', '这波操作我给满分！💯',
    '优秀是一种习惯，你们做到了！🏆', '老师都忍不住给你们鼓掌！👏', '今天的小红花非你们莫属！🌸',
    '我真幸运能遇到这么好的班级！🍀',
  ],

  negative: [
    '唔...有点小难过...😢', '大家要互相帮助哦～💪', '没关系，我们一起加油！🤝',
    '我会一直陪着你们的～💕', '小挫折而已，明天会更好！🌈', '咦？好像掉了点能量...🥺',
    '不要紧！本神兽相信你们！🌟', '犯错没关系，改正就是好孩子！💝', '嘿！打起精神来！我还在呢！🐱',
    '小小提醒：团结友爱最重要～🤗', '每个人都会犯错，重要的是改正！✨', '我看到你们的潜力了，别放弃！🌱',
    '下次一定能做得更好！我相信！🤞', '失败是成功之母，我们一起成长！🌻', '没关系，我会一直站在你们这边！🛡️',
    '跌倒不可怕，可怕的是不起来！加油！💥',
  ],

  levelUp: [
    '🎉 升级啦！升级啦！我好厉害！', '哇！我感觉浑身充满了力量！💪', '谢谢大家！我们一起成长啦！🌱',
    '新的等级，新的开始！冲鸭！🦆', '班主任快看！我又变强了！⭐', '发光发热就是现在！✨🔥',
    '这个班级太强了！我也跟着升级了！📈', 'Lv Up！战斗力爆表！💥',
  ],

  evolve: [
    '✨✨ 进...进化了？！我变帅了吗？', '天哪！我长大了！！好激动！！🎊', '新形态解锁！谢谢大家的爱！💖',
    '呜呜...进化太感动了...谢谢你们！😭✨', '咔嚓！蜕变！我变得更强了！🔥',
    '你们看到了吗？我变身了！帅不帅！😎', '感谢每一个加分和鼓励！这是大家的力量！🌟',
  ],

  sick: [
    '好难受...谁来帮帮我...😷', '呜呜，我需要大家的关爱...🥺', '好想快点好起来陪大家...💤',
    '大家要好好的...我会坚强的...💪😢', '生病了...但我知道你们会帮我的！🤒💕',
  ],

  heal: [
    '哇！我康复了！谢谢大家！💖', '满血复活！又可以陪大家啦！🎉', '大家的爱是最好的药！感动！😭✨',
    '恢复健康！让我们一起加油吧！💪🌟', '谢谢你们的照顾！我爱这个班！💝',
  ],

  classChallenge: [
    '全班今天把任务点亮啦！每一次认真、礼貌和坚持都在给班级加光。来，和我击个掌，我们继续把好习惯养成超能力！',
    '今天的集体能量很亮！大家一起完成挑战，不靠某一个人出风头，而是靠全班一点一点把好行为攒起来。击掌，继续冲！',
    '我看见了大家的努力：认真完成、互相支持、主动进步。全班一起把挑战拿下，这就是最棒的班级默契！',
  ],

  idle: [
    '今天天气真好呀～☀️', '哼个小曲儿 🎵～啦啦啦～', '老师在讲什么呀？我也要听！👂',
    '下课了一起去玩吧！🎮', 'zzz... 好困呀...💤', '咦？窗外有只小鸟！🐦',
    '大家笔记写好了吗？📝', '好想快点升级呀～', '今天的午饭吃什么呢？🤔',
    '偷偷看了下大家的积分...嘿嘿 🤫', '世界上最好的班级就是你们！🏆', '我觉得今天会有好事发生！🍀',
    '数学题好难啊...你们会做吗？😅', '语文课最有趣了！📚', '体育课我要给你们加油！📣',
    '美术课画的画能给我看看吗？🎨', '音乐课我们一起唱歌吧！🎤',
    '好期待放学后的社团活动！🏀', '今天的值日生辛苦了！🧹',
    '希望每个人都能实现自己的梦想！🚀', '我永远是这个班的一员！💝',
  ],

  click: [
    '嘻嘻！好痒～😆', '哎呀！谁戳我！', '喵呜～🐱', '干嘛呀～我在认真听课呢！',
    '嘿嘿，好开心！💕', '啵！❤️', '再戳我就要生气啦！😤', '哈哈哈，别闹～',
    '嗷呜～不要摸头啦！🙈', '戳戳戳！反弹！🔄', '我被戳傻了哈哈哈哈 😂',
    '有人叫我吗？我来了！🏃', '别闹别闹，老师在看了！👀',
    '嘘～现在是上课时间！🤫', '你的手指好温暖呀～☀️',
  ],
}

type MessageCategory = keyof typeof MOCK_MESSAGES

function getRandomMock(category: MessageCategory, extraMessages?: string[]): string {
  const pool = [...MOCK_MESSAGES[category], ...(extraMessages || [])]
  return pool[Math.floor(Math.random() * pool.length)]
}

// DeepSeek API call
export async function callDeepSeekAPI(
  systemPrompt: string,
  userMessage: string,
  apiKey: string,
  apiBaseUrl: string,
): Promise<string> {
  const url = apiBaseUrl.replace(/\/+$/, '') + '/chat/completions'
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      max_tokens: 600,
      temperature: 0.9,
    }),
  })

  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new Error(`API ${response.status}: ${errText.slice(0, 100)}`)
  }

  const data = await response.json()
  return data.choices?.[0]?.message?.content || '（思考中...）'
}

// User message templates for different scenarios
function buildUserMessage(scenario: string, data: Record<string, unknown> = {}): string {
  const templates: Record<string, string> = {
    positive: `刚刚发生了一件好事：${data.studentName || '有同学'}做了"${data.behaviorName || '好的行为'}"，获得了+${data.points || 0}分。请用超可爱的方式夸一下！`,
    negative: `刚刚发生了一件不太好的事：${data.studentName || '有同学'}做了"${data.behaviorName || '不太好的行为'}"，被扣了${data.points || 0}分。请温柔地鼓励一下。`,
    levelUp: `我升级到了 Lv.${data.level || '?'}！请用超级激动的方式庆祝一下！`,
    evolve: `我进化了！现在是${data.stage === 'adult' ? '成长期' : '幼年期'}！请用超级感动的方式表达！`,
    sick: `我生病了...健康度降到0了。请用可怜又坚强的方式求安慰。`,
    heal: `我康复了！大家的连续正向行为治好了我。请用感动的方式感谢。`,
    classChallenge: `今天全班完成了"${data.challengeTitle || '今日全班挑战'}"：目标是${data.challengeTarget || '?'}${data.challengeUnit || '次'}，当前累计${data.positiveCount || '?'}。这段时间主要正向行为有：${data.behaviorSummary || '认真、友爱、坚持'}。${data.topGroupName ? `小组亮点：${data.topGroupName}。` : ''}请你作为班宠写一段鼓舞士气的话，60到90个中文字符，语气可爱、有力量、适合小学生。不要提及任何个人姓名，不要表扬某一个同学，只称呼"全班"、"大家"或"各小组"。最后自然邀请大家和你击掌。`,
    idle: `现在是课间/上课中，请随便说一句可爱的话。`,
  }

  return templates[scenario] || '请说一句可爱的话吧！'
}

// Main AI interface
export async function getAiResponse(
  scenario: string,
  data: Record<string, unknown> = {},
): Promise<string> {
  // Check if real AI is enabled
  let aiEnabled = false
  let apiKey = ''
  let apiBaseUrl = 'https://api.deepseek.com'
  let systemPrompt = '你是一只班级共养的神兽宠物，性格超可爱、亲和力极高。'

  try {
    const settings = await window.electronAPI?.db.all(
      "SELECT key, value FROM settings WHERE key IN ('ai_enabled', 'ai_api_key', 'ai_api_base_url', 'ai_system_prompt')"
    ) as Array<{ key: string; value: string }>

    if (settings) {
      for (const s of settings) {
        if (s.key === 'ai_enabled') aiEnabled = s.value === 'true'
        if (s.key === 'ai_api_key') apiKey = s.value
        if (s.key === 'ai_api_base_url') apiBaseUrl = s.value
        if (s.key === 'ai_system_prompt') systemPrompt = s.value
      }
    }
  } catch {
    // Not in Electron environment, use mock
  }

  // Custom prompt override (for diary etc.)
  const customPrompt = data.prompt as string | undefined

  // If AI not enabled or no API key, use mock
  if (!aiEnabled || !apiKey) {
    if (customPrompt) {
      // Generate a simple mock diary
      return generateMockDiary(customPrompt)
    }
    if (scenario === 'classChallenge') {
      return generateMockClassChallenge(data)
    }
    const category = scenario as MessageCategory
    if (category in MOCK_MESSAGES) {
      return getRandomMock(category)
    }
    return getRandomMock('idle')
  }

  // Try real API
  try {
    let userMessage: string
    if (customPrompt) {
      userMessage = customPrompt
    } else {
      userMessage = buildUserMessage(scenario, data)
    }
    return await callDeepSeekAPI(systemPrompt, userMessage, apiKey, apiBaseUrl)
  } catch (e) {
    console.warn('DeepSeek API failed, falling back to mock:', e)
    if (customPrompt) {
      return generateMockDiary(customPrompt)
    }
    if (scenario === 'classChallenge') {
      return generateMockClassChallenge(data)
    }
    const category = scenario as MessageCategory
    if (category in MOCK_MESSAGES) {
      return getRandomMock(category)
    }
    return getRandomMock('idle')
  }
}

function generateMockClassChallenge(data: Record<string, unknown>): string {
  const title = String(data.challengeTitle || '今日全班挑战')
  const behaviorSummary = String(data.behaviorSummary || '认真、友爱、坚持')
  const topGroupName = String(data.topGroupName || '')
  const groupPart = topGroupName ? `，${topGroupName}也贡献了很亮的能量` : ''
  return `全班把「${title}」点亮啦！我看见了${behaviorSummary}${groupPart}。这不是一个人的高光，是大家一起攒出的班级力量。来，和我击个掌！`
}

// Generate mock diary from actual data when AI is unavailable
function generateMockDiary(promptData: string): string {
  const today = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
  })

  // Parse sections more robustly using the section markers
  const sections: Record<string, string[]> = {}
  const markers = [
    '贡献榜 TOP5', '积分榜 TOP5', '需要改进的同学',
    '今日任务完成情况', '未完成任务的同学', '今日新增正向行为', '今日提醒事项',
  ]

  let currentSection = ''
  for (const line of promptData.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue

    // Check if this line starts a new section
    let found = false
    for (const marker of markers) {
      if (trimmed.includes(marker)) {
        currentSection = marker
        sections[currentSection] = []
        found = true
        break
      }
    }
    if (found) continue

    // Stop at writing requirements
    if (trimmed.startsWith('写作要求') || trimmed.startsWith('请以班级')) break

    // Add to current section
    if (currentSection && !trimmed.startsWith('角色设定') && !trimmed.startsWith('【')) {
      sections[currentSection].push(trimmed)
    }
  }

  // Build diary from extracted sections
  const lines: string[] = []
  lines.push(`亲爱的同学们：`)
  lines.push('')
  lines.push(`今天是${today}！让我来总结一下今天班级的表现吧～`)

  // Contributors
  const contrib = sections['贡献榜 TOP5'] || []
  if (contrib.length > 0) {
    lines.push('')
    lines.push('🏆 贡献榜前列（为班级贡献最多的同学）：')
    contrib.forEach(c => lines.push(`  ${c}`))
    lines.push('你们是班级的骄傲！每一次举手发言、每一次帮助同学，都让我们的班集体更加温暖 💕')
  }

  // Points leaders
  const pts = sections['积分榜 TOP5'] || []
  if (pts.length > 0) {
    lines.push('')
    lines.push('📊 积分榜前列：')
    pts.forEach(p => lines.push(`  ${p}`))
  }

  // Today's tasks
  const tasks = sections['今日任务完成情况'] || []
  if (tasks.length > 0) {
    lines.push('')
    lines.push('📋 今日完成任务：')
    tasks.forEach(t => lines.push(`  ${t}`))
  }

  // Pending tasks
  const pending = sections['未完成任务的同学'] || []
  if (pending.length > 0) {
    lines.push('')
    lines.push('⏳ 还有任务没完成的同学，明天要加油哦：')
    pending.forEach(p => lines.push(`  ${p}`))
    lines.push('别灰心！明天早点来，我陪你们一起完成任务！💪')
  } else {
    lines.push('')
    lines.push('🎉 太棒了！所有同学都完成了任务！')
  }

  // Improvements
  const improve = sections['需要改进的同学'] || []
  if (improve.length > 0) {
    lines.push('')
    lines.push('💪 成长路上我们一起进步：')
    improve.forEach(n => lines.push(`  ${n}`))
    lines.push('每个人都会犯错，重要的是从中学习。明天一定会更好！🌈')
  }

  // Today positive
  const tPos = sections['今日新增正向行为'] || []
  if (tPos.length > 0) {
    lines.push('')
    lines.push('🌞 今日正能量瞬间：')
    tPos.forEach(p => lines.push(`  ${p}`))
  }

  // Today negative  
  const tNeg = sections['今日提醒事项'] || []
  if (tNeg.length > 0) {
    lines.push('')
    lines.push('🌧 今日小提醒：')
    tNeg.forEach(n => lines.push(`  ${n}`))
  }

  lines.push('')
  lines.push('每一天都是新的开始，每一次努力都算数。我爱这个班级，爱每一个正在努力变好的你们！')
  lines.push('')
  lines.push('—— 爱你们的小神兽 🐱')

  return lines.join('\n')
}

// Pre-built responses for direct mock use (no API call needed)
export function getMockMessage(category: MessageCategory): string {
  return getRandomMock(category)
}
