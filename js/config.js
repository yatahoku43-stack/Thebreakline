// Firebaseの接続設定。ゲーム本体(game.js)より先に読み込む
const FIREBASE_CONFIG = {
    // Firebaseコンソールのウェブアプリ設定からコピー
    apiKey: "AIzaSyCLWYobpGtkIJo7YOGILeA5xM53jCBAjzs",
    authDomain: "ai-studio-applet-webapp-2e25f.firebaseapp.com",
    databaseURL: "https://ai-studio-applet-webapp-2e25f-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "ai-studio-applet-webapp-2e25f",
    storageBucket: "ai-studio-applet-webapp-2e25f.firebasestorage.app",
    messagingSenderId: "792762300323",
    appId: "1:792762300323:web:cc57952798b35dcc860c16"
};

// 2つ目のサーバー(人が多い方へ入る。1サーバー最大30人)
const FIREBASE_CONFIG_2 = {
    apiKey: "AIzaSyDjah1E8ht8Jcqz0-mqdxjJ3GAVLrMAGto",
    authDomain: "robloxdoors.firebaseapp.com",
    databaseURL: "https://robloxdoors-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "robloxdoors",
    storageBucket: "robloxdoors.firebasestorage.app",
    messagingSenderId: "1023665567614",
    appId: "1:1023665567614:web:bc036a9c9d31e2bd60a52f"
};

// ランク戦の計算役(GAS)のURL。入れると試合の結果がすぐ反映される。空でも1分ごとの自動実行で反映される
const RANK_GAS_URL = '';

// P2Pの追加のTURN/STUNサーバー(あれば)。例: [{ urls: 'turn:...', username: '...', credential: '...' }]
const P2P_EXTRA_ICE = [];
