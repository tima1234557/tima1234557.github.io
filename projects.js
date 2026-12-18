// 接案作品共用一個作品牆入口。每支影片在索引及內頁都有獨立連結。
window.FEATURED = ['wait','office','shibuya','client-firedance'];
window.CLIENT_FILMS = [
 {id:'client',title:'他里霧舊聖你沒來市集',full:'深耕計畫目標二｜2025 他里霧舊聖你沒來市集',cover:'client.jpg',video:'n9ROoPGSCAo'},
 {id:'client-capture',title:'虎科大永續週・微藻君捕碳',full:'深耕計畫目標二｜虎科大永續週 啟動微藻固碳系統＆微藻君捕碳',cover:'client-capture.jpg',video:'sRan1KiG28Q',external:true},
 {id:'client-algae',title:'微藻固碳啟動儀式暨永續週成果展',full:'虎科大 114 年微藻固碳系統啟動儀式暨永續週成果展',cover:'client-algae.jpg',video:'iEPUhEdAMOs'},
 {id:'client-guanta',title:'雲林縣廣達游於藝計畫成果',full:'113 學年度雲林縣廣達游於藝計畫成果－虎科大',cover:'client-guanta.jpg',video:'7qqG6uK02sU',external:true},
 {id:'client-firedance',title:'社團委託火舞拍攝紀錄',cover:'client-firedance.jpg',video:'dGLaeHGJrQ0'}
];

// 作品牆由正上方開始，依順時針排列。id 對應 previews/media.js 裡的封面及預覽片。
// 加入 preview: 'previews/檔名.mp4' 可覆蓋循環短片。沒有本機影片時以封面顯示。
window.PORTFOLIO = [
 {id:'wait',title:'Wait a moment',category:'短片',kind:'敘事短片 · AI 輔助合成',cover:'wait.jpg',video:'yob6AcLY3JY',
  role:'導演、拍攝與剪輯',tools:'Higgsfield、Gemini、Seedance 2.0、After Effects、DaVinci Resolve',
  copy:'短片後半段，一雙巨手出現在主角身旁。我將實拍演員去背，與 AI 生成的巨手合成。'},
 {id:'office',title:'Security Office',category:'3D',kind:'3D 場景 · Fan Art',cover:'project6.webp',video:'xjKorH60JpQ',art:'lGBkNO',
  role:'基礎建模、材質與場景製作',tools:'Blender、Marmoset Toolbag 5、Substance 3D Painter、Unreal Engine 5、Gemini',
  copy:'以《Five Nights at Freddy’s》的保全室為原型，用斑駁的牆面與昏暗的燈光呈現荒廢感。部分貼圖由 Gemini 輔助生成。'},
 {id:'shibuya',title:'虎尾澀谷',category:'短片',kind:'敘事短片',cover:'shibuya.jpg',video:'omE2RLQAE40',
  role:'導演、拍攝與剪輯',tools:'Gemini、After Effects、DaVinci Resolve',
  copy:'從故事發想、分鏡到現場拍攝，我參與了這部短片的導演工作，也負責後期剪輯。'},
 {id:'cassette',title:'Worn Cassette Player',category:'3D',kind:'3D 道具',cover:'project7.webp',art:'3EOyVJ',
  role:'硬表面建模、烘焙與貼圖',tools:'Blender、Marmoset Toolbag 5、Substance 3D Painter',
  copy:'這台隨身聽是我的硬表面建模練習。機殼的磨損和細小刮痕，記錄了反覆使用留下的痕跡。'},
 {id:'roulette',title:'異世界短片',full:'關於楷煊掉到異世界沒錢去玩俄羅斯輪盤這檔事',lines:['關於楷煊掉到異世界','沒錢去玩俄羅斯輪盤','這檔事'],category:'短片',kind:'敘事短片',cover:'roulette.jpg',video:'C6zN-VUJXMQ',
  role:'導演、拍攝與剪輯',tools:'After Effects、DaVinci Resolve',
  copy:'身無分文的楷煊掉進異世界，捲入一場俄羅斯輪盤遊戲。'},
 {id:'corridor',title:'Abandoned Corridor',category:'3D',kind:'3D 場景',cover:'project8.webp',art:'0lKVDG',
  role:'3D 美術製作',tools:'Blender、Marmoset Toolbag 5、Substance 3D Painter、Unreal Engine 5',
  copy:'走廊深處只剩幾盞日光燈，側門的光勾出地上的紙箱與雜物。'},
 {id:'music',title:'MV 拍攝',full:'麥克華斯激不得 MV',category:'MV',kind:'音樂錄影帶',cover:'music.jpg',video:'gqVl_r3T1EI',
  role:'導演、拍攝與剪輯',tools:'After Effects、DaVinci Resolve',
  copy:'我與團隊共同執導這支 MV，參與現場拍攝並完成後期剪輯。'},
 {id:'client',title:'接案影像',category:'接案',kind:'接案影像',cover:CLIENT_FILMS[0].cover,video:CLIENT_FILMS[0].video,
  films:CLIENT_FILMS,playlist:'PLs9J4KEc2YUNai37oCiR3GGRIG0rfF9u0',role:'拍攝與剪輯',tools:'After Effects、DaVinci Resolve'}
];
window.SHOWREEL = { id:'reel',title:'Showreel',kind:'2024 – 2026',cover:'reel-eyes.jpg',video:'G1U1Qlhq5wU',role:'攝影、剪輯、AI 輔助合成與 3D 美術',copy:'2024 到 2026 年的創作選輯，收錄實拍、影片剪輯、AI 輔助合成，以及用 Blender 和 Unreal Engine 製作的 3D 場景。' };
