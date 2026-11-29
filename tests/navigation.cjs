async function navigate(page,key){await page.locator('[data-page='+key+']').click();}
module.exports={navigate};
