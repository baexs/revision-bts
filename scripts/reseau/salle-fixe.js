/* Les deux images de la salle éteinte (téléphone et PC), dessinées par la vraie salle. Les voyants, la fibre et les jours
   de l'élève sont posés dessus par reseau/fixe.js. À refaire si le décor, l'éclairage ou POSES (reseau/plan.js) changent.
   Usage : node scripts/serveur-local.js 8771 --essai, puis npx electron scripts/reseau/salle-fixe.js http://localhost:8771 */
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path'), os = require('os');
const racine = path.join(__dirname, '..', '..'), url = process.argv[2] || 'http://localhost:8771', HAUTEUR = { large: 1000, haute: 1200 };
app.setPath('userData', path.join(os.tmpdir(), 'fixe-' + process.pid)); app.commandLine.appendSwitch('force-device-scale-factor', '1'); app.on('window-all-closed', () => {});
app.whenReady().then(async () => { const { POSES } = await import('../../reseau/plan.js');
  for (const nom of Object.keys(POSES)) { const p = POSES[nom], h = HAUTEUR[nom], w0 = Math.round(h * p.asp);
    const w = new BrowserWindow({ show: false, width: 1200, height: 800, webPreferences: { offscreen: true, backgroundThrottling: false, partition: 'f' + nom } }), js = (x) => w.webContents.executeJavaScript(x);
    const d = w.webContents.debugger; await w.loadURL(url + '/confidentialite.html'); d.attach('1.3'); await d.sendCommand('Emulation.setDeviceMetricsOverride', { width: w0, height: h, deviceScaleFactor: 1, mobile: false });
    await js(`localStorage.setItem('btsE4welcome.v2','1');1`); await w.loadURL(url + '/#reseau');
    const b64 = await js(`(async()=>{let Z;for(let i=0;i<300;i++){const v=document.querySelector('script[src*="app.js"]').src.split('?v=')[1]||'';const m=await import('./reseau/reseau.js'+(v&&v!=='dev'?'?v='+v:''));Z=m.instance();if(Z&&Z.etat().repos)break;await new Promise(r=>setTimeout(r,60));}
      await new Promise(r=>setTimeout(r,2500)); Z.S.etats(()=>0,new Set()); Z.S.tendre([]); Z.S.affiche('',''); Object.assign(Z.c,${JSON.stringify({ a: p.a, s: p.s, y: p.y, b: p.b, st: p.st, yt: p.yt, f: p.f, u: 0, d: 0, v: 0, l: 0, n: 1, m: 0 })});
      Z.point(0,-1); Z.R.dessine(Z.S.scene,Z.cam,true); Z.R.dessine(Z.S.scene,Z.cam,true);
      const t=document.querySelector('.rz-c'),c=document.createElement('canvas');c.width=${w0};c.height=${h};const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(t,0,0,c.width,c.height);return c.toDataURL('image/webp',.78).split(',')[1];})()`);
    const f = path.join(racine, 'reseau', 'salle-' + nom + '.webp'); fs.writeFileSync(f, Buffer.from(b64, 'base64')); console.log(path.basename(f), w0 + ' × ' + h, Math.round(fs.statSync(f).size / 1024) + ' Ko'); w.destroy();
  } app.quit();
});
