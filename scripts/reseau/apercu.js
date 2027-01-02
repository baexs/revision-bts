/* Les deux aperçus du réseau (nuit et aube) montrés sur l'accueil et dans Progression.
   Usage : node scripts/serveur-local.js 8771 --essai, puis npx electron scripts/reseau/apercu.js http://localhost:8771
   La progression montrée est inventée, et le nombre de jours est masqué : l'image ne ment à personne. */
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path'), os = require('os');
const racine = path.join(__dirname, '..', '..'), url = process.argv[2] || 'http://localhost:8771', N = require(path.join(racine, 'data', 'reseau.js'));
app.setPath('userData', path.join(os.tmpdir(), 'apercu-' + process.pid)); app.commandLine.appendSwitch('force-device-scale-factor', '1'); app.on('window-all-closed', () => {});
const attend = (ms) => new Promise((r) => setTimeout(r, ms)), hasard = (i, t) => Math.abs(Math.sin(i * 12.9898 + t * 78.233) * 43758.5453) % 1;
app.whenReady().then(async () => {
  for (const [nom, theme] of [['nuit', 'dark'], ['aube', 'light']]) {
    const w = new BrowserWindow({ show: false, width: 1600, height: 900, webPreferences: { offscreen: true, backgroundThrottling: false, partition: 'a' + nom } }), js = (x) => w.webContents.executeJavaScript(x);
    await w.loadURL(url + '/confidentialite.html'); const ex = {};
    Object.keys(N.RATTACHE || {}).forEach((t, k) => { for (let i = 1; i <= 80; i++) { const h = hasard(i, k); if (h < 0.72) ex[t + '-' + String(i).padStart(2, '0')] = { ok: h < 0.6 ? 1 : 0, ko: h < 0.6 ? 0 : 1, last: h < 0.6 ? 'ok' : 'ko', a: '' }; } });
    await js(`localStorage.setItem('btsE4welcome.v2','1');localStorage.setItem('btsE4theme','${theme}');localStorage.setItem('btsE4rev.v1',${JSON.stringify(JSON.stringify({ ex }))});1`);
    await w.loadURL(url + '/#reseau'); const b64 = await js(`(async()=>{let Z;for(let i=0;i<200;i++){const v=document.querySelector('script[src*="app.js"]').src.split('?v=')[1]||'';const m=await import('./reseau/reseau.js'+(v&&v!=='dev'?'?v='+v:''));Z=m.instance();if(Z&&Z.etat().repos)break;await new Promise(r=>setTimeout(r,60));}
      await new Promise(r=>setTimeout(r,1800)); Z.S.affiche('',''); Z.S.enseignes.visible=false; Object.assign(Z.c,{a:.34,s:-25.5,y:12.5,b:.05,st:3,yt:1.6,f:44}); Z.S.U.uMini.value=1; Z.point(0,-1); Z.S.U.uLettres.value=0.35; Z.R.dessine(Z.S.scene,Z.cam,true); Z.R.dessine(Z.S.scene,Z.cam,true);
      const t=document.querySelector('.rz-c'),c=document.createElement('canvas');c.width=1120;c.height=630;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(t,0,0,1120,630);return c.toDataURL('image/webp',.8).split(',')[1];})()`);
    const f = path.join(racine, 'reseau', 'apercu-' + nom + '.webp'); fs.writeFileSync(f, Buffer.from(b64, 'base64')); console.log(path.basename(f), Math.round(fs.statSync(f).size / 1024) + ' Ko'); w.destroy(); await attend(400);
  } app.quit();
});
