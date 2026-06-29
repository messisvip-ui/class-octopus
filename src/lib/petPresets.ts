import softCloudFox from '../assets/pet-presets/soft-cloud-fox/adult-normal.png'
import neonDragonCat from '../assets/pet-presets/neon-dragon-cat/adult-normal.png'
import guardianLion from '../assets/pet-presets/guardian-lion/adult-normal.png'
import technoBunny from '../assets/pet-presets/techno-bunny/adult-normal.png'
import sproutDeer from '../assets/pet-presets/sprout-deer/adult-normal.png'
import mischiefMoonMonster from '../assets/pet-presets/mischief-moon-monster/adult-normal.png'

export interface PetPreset {
  id: string
  name: string
  style: string
  description: string
  preview: string
}

export const PET_PRESETS: PetPreset[] = [
  {
    id: 'soft-cloud-fox',
    name: '云朵星狐',
    style: '软萌治愈',
    description: '柔软、亲近、适合低年级和日常表扬。',
    preview: softCloudFox,
  },
  {
    id: 'neon-dragon-cat',
    name: '霓虹电喵',
    style: '酷炫潮玩',
    description: '活力强、节奏快，适合课堂挑战和小组竞赛。',
    preview: neonDragonCat,
  },
  {
    id: 'guardian-lion',
    name: '金甲守护狮',
    style: '霸气守护',
    description: '有班级荣誉感，适合升级和全班奖励仪式。',
    preview: guardianLion,
  },
  {
    id: 'techno-bunny',
    name: '星屏机兔',
    style: '科技未来',
    description: '清爽、有未来感，适合一体机和信息科技课堂。',
    preview: technoBunny,
  },
  {
    id: 'sprout-deer',
    name: '森芽小鹿',
    style: '植物自然',
    description: '温柔、成长感强，适合习惯养成和阅读氛围。',
    preview: sproutDeer,
  },
  {
    id: 'mischief-moon-monster',
    name: '月牙捣蛋兽',
    style: '怪萌潮玩',
    description: '原创怪萌毛绒小兽，调皮但亲近，适合更有潮玩感的班级氛围。',
    preview: mischiefMoonMonster,
  },
]
