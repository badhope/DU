import { describe, expect, it } from 'vitest'
import { articleCategories, countArticlesByCategory, filterArticles } from '../app/utils/articles'

const ITEMS = [
  { title: '三套系统的边界', subtitle: '八字与紫微', category: '方法论', summary: '先承认边界' },
  { title: '怎样问一个好问题', subtitle: '可检验的处境', category: '方法论', summary: '把问题写具体' },
  { title: '应验簿怎么用', subtitle: '回填与校准', category: '实践', summary: '交给时间核对' },
]

describe('文章分类与筛选', () => {
  it('分类顺序稳定且计数正确', () => {
    expect(articleCategories(ITEMS)).toEqual(['全部', '方法论', '实践'])
    expect(countArticlesByCategory(ITEMS)).toEqual({ 全部: 3, 方法论: 2, 实践: 1 })
  })

  it('可以组合分类与关键词筛选', () => {
    expect(filterArticles(ITEMS, { category: '全部', keyword: '' })).toHaveLength(3)
    expect(filterArticles(ITEMS, { category: '方法论', keyword: '' })).toHaveLength(2)
    expect(filterArticles(ITEMS, { category: '全部', keyword: '时间' }).map((item) => item.title)).toEqual(['应验簿怎么用'])
    expect(filterArticles(ITEMS, { category: '实践', keyword: '八字' })).toHaveLength(0)
  })
})
