async function navigate(page,key){if(key==='schedule'){await page.locator('[data-page=day]').click();if(!await page.locator('#dailyScheduleView').isVisible())await page.getByRole('button',{name:'Show Schedule',exact:true}).click();return;}await page.locator('[data-page='+key+']').click();}
module.exports={navigate};
