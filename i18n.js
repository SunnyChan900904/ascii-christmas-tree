// All on-screen text. Step entries: [short name, hand hint, mouse hint].
export const TEXT = {
  en: {
    lang: 'en', title: 'Hand-Grown Christmas Tree',
    heading: 'Grow a tree with your hands', privacy: 'The camera picture is processed in your browser and never uploaded.',
    go: 'Turn on camera', mouse: 'Use mouse instead', starting: 'Starting…', loading: 'Loading hand tracking…', retry: 'Try the camera again',
    blocked: 'Camera access is blocked. Allow it from the address bar, then try again.', insecure: 'The camera only works when this page is opened from http://localhost or https.',
    failed: 'The camera could not start: ', doneHand: 'Merry Christmas! Hold up two fists to start again', doneMouse: 'Merry Christmas! Press R to start again',
    keys: { Space: 'do next step', P: 'play all', V: 'reel layout', H: 'hide text', L: '中文', R: 'restart' },
    steps: {
      ground: ['ground', 'Open one palm to lay the ground', 'Click to lay the ground'],
      tree: ['tree', 'Point and draw circles to grow the tree', 'Hold and draw circles to grow the tree'],
      star: ['star', 'Pinch thumb and finger to light the star', 'Click to light the star'],
      lights: ['lights', 'Point and draw circles to wind the lights', 'Hold and draw circles to wind the lights'],
      presents: ['presents', 'Open both palms to drop the presents', 'Click to drop the presents'],
      reindeer: ['reindeer', 'Make a heart with both hands', 'Click to call the reindeer'],
      snow: ['snow', 'Bunch your fingertips and sprinkle some snow', 'Click to make it snow'],
    },
  },
  zh: {
    lang: 'zh-Hant', title: '用雙手種一棵聖誕樹',
    heading: '用雙手種一棵聖誕樹', privacy: '鏡頭畫面只會在你的瀏覽器內處理，不會上傳。',
    go: '開啟鏡頭', mouse: '改用滑鼠', starting: '啟動中…', loading: '正在載入手部追蹤…', retry: '再試一次',
    blocked: '鏡頭權限被封鎖了。請在網址列允許使用鏡頭，然後再試一次。', insecure: '請用 http://localhost 或 https 開啟這個頁面，鏡頭才能使用。',
    failed: '無法啟動鏡頭：', doneHand: '聖誕快樂！舉起雙拳就能重新開始', doneMouse: '聖誕快樂！按 R 重新開始',
    keys: { Space: '下一步', P: '自動播放', V: '直式版面', H: '隱藏文字', L: 'English', R: '重新開始' },
    steps: {
      ground: ['地面', '張開一隻手掌，鋪出地面', '點一下，鋪出地面'],
      tree: ['聖誕樹', '伸出食指畫圈，讓樹長高', '按住滑鼠畫圈，讓樹長高'],
      star: ['星星', '捏合拇指和食指，點亮星星', '點一下，點亮星星'],
      lights: ['彩燈', '伸出食指畫圈，繞上彩燈', '按住滑鼠畫圈，繞上彩燈'],
      presents: ['禮物', '張開雙手，讓禮物落下', '點一下，讓禮物落下'],
      reindeer: ['馴鹿', '雙手比愛心，召喚馴鹿', '點一下，召喚馴鹿'],
      snow: ['雪', '收攏指尖，輕輕撒雪', '點一下，開始下雪'],
    },
  },
};
