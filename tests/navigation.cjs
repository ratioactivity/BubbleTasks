const groups={day:'planner',schedule:'planner',daily:'planner',columns:'tasks',tabs:'tasks',notes:'library',watchlist:'library',bookmarks:'library',quicklinks:'library',details:'work',calculators:'tools'};
async function navigate(page,key){await page.locator('[data-group='+groups[key]+']').click();const button=page.locator('[data-page='+key+']');if(await button.isVisible())await button.click();}
module.exports={navigate};
