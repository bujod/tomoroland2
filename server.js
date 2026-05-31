const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

function getTomoroHeaders() {
    return {
        "Accept-Encoding": "gzip",
        "appChannel": "google play",
        "appLanguage": "en",
        "Content-Type": "application/json",
        "countryCode": "id",
        "deviceCode": "19fb25e2e6ebebd3",
        "revision": "3.4.3",
        "timeZone": "Asia/Bangkok",
        "token": "",
        "User-Agent": "okhttp/5.1.0",
        "wToken": ""
    };
}

// Cache global
let cachedStores = [];
let lastFetchTime = 0;
const CACHE_DURATION = 60 * 60 * 1000;

async function fetchStores() {
    if (cachedStores.length > 0 && (Date.now() - lastFetchTime < CACHE_DURATION)) {
        return cachedStores;
    }
    const pagePromises = [];
    for (let pageNo = 1; pageNo <= 25; pageNo++) {
        const url = `https://api-service.tomoro-coffee.id/portal/app/basic/storeInfo/getStoreList/v3?pageNo=${pageNo}&centerPointLatitude=-6.214722&centerPointLongitude=106.845001&pageSize=50`;
        pagePromises.push(axios.get(url, { headers: getTomoroHeaders() }).catch(() => null));
    }
    const responses = await Promise.all(pagePromises);
    let allStores = [];
    responses.forEach(r => {
        if (r?.data?.data?.records) allStores = allStores.concat(r.data.data.records);
    });
    if (allStores.length > 0) {
        cachedStores = allStores;
        lastFetchTime = Date.now();
    }
    return allStores;
}

// Redirect root ke /beranda
app.get('/', (req, res) => res.redirect('/beranda'));

// Halaman Beranda
app.get('/beranda', (req, res) => {
    res.render('beranda');
});

// Halaman Outlet (daftar toko)
app.get('/outlets', async (req, res) => {
    try {
        const stores = await fetchStores();
        res.render('outlets', { stores });
    } catch (error) {
        res.render('outlets', { stores: cachedStores.length > 0 ? cachedStores : [] });
    }
});

// Halaman Menu berdasarkan storeCode
app.get('/menu/:storeCode', async (req, res) => {
    const storeCode = req.params.storeCode;
    const storeName = req.query.name || storeCode;
    const url = `https://api-service.tomoro-coffee.id/portal/app/basic/menu/getMenuList?storeCode=${storeCode}&mainMenuType=1`;
    try {
        const response = await axios.get(url, { headers: getTomoroHeaders() });
        const menuGroups = response.data?.data?.menuVos || [];
        res.render('menu', { storeCode, storeName, menuGroups });
    } catch (error) {
        res.render('menu', { storeCode, storeName, menuGroups: [] });
    }
});

// Halaman Saya (profil statis)
app.get('/saya', (req, res) => res.render('saya'));

if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
}

module.exports = app;
