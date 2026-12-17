using System;
using System.Drawing;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

// These checks run only under a dedicated, randomly named test profile.
// They exercise the actual packaged WebView2 UI, including a full process restart.
internal static class Verify
{
    static readonly StringBuilder report = new StringBuilder();
    static async Task Expect(CoreWebView2 core, string name, string expression)
    {
        string value = null;
        for (int attempt=0; attempt<50; attempt++) {
            value = await core.ExecuteScriptAsync("Boolean(" + expression + ")");
            if (value == "true") { report.AppendLine("OK " + name); return; }
            await Task.Delay(100);
        }
        throw new Exception(report.ToString() + name + " failed (" + value + "): " + core.Source);
    }
    static async Task Page(CoreWebView2 core, string url, string condition)
    {
        var done = new TaskCompletionSource<bool>();
        EventHandler<CoreWebView2NavigationCompletedEventArgs> handler = (s,e) => done.TrySetResult(e.IsSuccess);
        core.NavigationCompleted += handler;
        core.Navigate(Program.Site + url);
        var completed = await Task.WhenAny(done.Task, Task.Delay(10000));
        core.NavigationCompleted -= handler;
        if (completed != done.Task || !done.Task.Result) throw new Exception("Navigation failed: " + url);
        await Expect(core, url, "window.IGDesktop && document.querySelector('.app-tools') && (" + condition + ")");
    }
    static async Task Export(CoreWebView2 core, string id, string ext, string match)
    {
        await core.ExecuteScriptAsync("document.getElementById('" + id + "').click()");
        string target = Path.Combine(Program.Home,"export." + ext);
        for(int i=0; i<100; i++) {
            try {
                if (File.Exists(target) && File.ReadAllText(target).Contains(match)) {
                    report.AppendLine("OK " + ext + " export");
                    return;
                }
            } catch(IOException) {}
            await Task.Delay(100);
        }
        throw new Exception(report.ToString() + "Export failed: " + ext);
    }
    public static async Task Run(CoreWebView2 core)
    {
        report.AppendLine("Runtime " + core.Environment.BrowserVersionString);
        if (Program.Test == "--check-write") {
            await Page(core, "index.html", "document.querySelectorAll('#showcase svg').length === 4 && [...document.images].every(i=>i.naturalWidth>0)");
            await Task.Delay(800);
            using (var f = File.Create(Path.Combine(Program.Home,"home.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            await Page(core,"exercises.html","document.querySelectorAll('.excard').length === 60");
            await Page(core,"plans.html","document.querySelectorAll('#planTabs .chip').length === 8");
            await Page(core,"log.html?plan=beginner&day=0&focus=1","document.querySelector('.lgitem .w')");
            await core.ExecuteScriptAsync("document.getElementById('autoRecovery').click()");
            await Expect(core,"recovery enabled","document.querySelectorAll('#recoveryList button').length===1");
            await core.ExecuteScriptAsync("document.querySelector('.lgitem .w').value=20;document.querySelector('.lgitem .r').value=8;document.querySelector('#lgSave').click()");
            await Expect(core,"save","JSON.parse(localStorage.ig_log_sessions)[0].entries[0].sets[0].r===8");
            await core.ExecuteScriptAsync("let input=document.querySelector('.lgitem .w');input.value=22.5;input.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#lgNext').click()");
            await Expect(core,"draft","JSON.parse(localStorage.ig_log_draft).position===1");
            await Expect(core,"automatic recovery point","document.querySelectorAll('#recoveryList button').length===2");
            await Export(core,"lgExport","json","22.5");
            await Expect(core,"backup status","!!localStorage.getItem('ig_log_last_export')");
            await Export(core,"lgCsv","csv","160");
            await Task.Delay(1600);
        } else if (Program.Test == "--check-import") {
            await Page(core,"log.html","!localStorage.ig_log_sessions && !localStorage.ig_log_draft");
            string payload = JsonString(File.ReadAllText(Path.Combine(Program.Home,"export.json")));
            await core.ExecuteScriptAsync("window.alert=msg=>window.qaMessage=msg;window.confirm=()=>false;" +
                "function pick(text){let dt=new DataTransfer();dt.items.add(new File([text],'check.json',{type:'application/json'}));" +
                "let input=document.getElementById('lgImportFile');input.files=dt.files;input.dispatchEvent(new Event('change'))}pick(" + payload + ")");
            await Expect(core,"preview", "document.getElementById('restoreDialog').open && document.querySelectorAll('#restoreList input:checked').length===2");
            await core.ExecuteScriptAsync("document.getElementById('restoreApply').click()");
            await Expect(core,"cancel keeps profile empty","!localStorage.ig_log_sessions && !localStorage.ig_log_draft");
            await core.ExecuteScriptAsync("window.confirm=()=>true;document.getElementById('restoreApply').click()");
            await Expect(core,"restore to fresh profile","document.querySelector('#lgJump').value==='1' && document.querySelector('.lgitem .w').value==='22.5' && JSON.parse(localStorage.ig_log_sessions)[0].entries[0].sets[0].r===8");
            await core.ExecuteScriptAsync("let invalid=JSON.parse(" + payload + ");invalid.draft.entries[0].sets[0].w=-1;pick(JSON.stringify(invalid))");
            await Expect(core,"skip invalid draft","document.querySelector('#restoreList input[value=draft]').disabled && document.querySelectorAll('#restoreList input:checked').length===1");
            await core.ExecuteScriptAsync("document.getElementById('restoreApply').click()");
            await Expect(core,"partial restore keeps draft","JSON.parse(localStorage.ig_log_draft).entries[0].sets[0].w===22.5 && !document.getElementById('restoreDialog').open");
        } else {
            await Page(core,"log.html","document.querySelector('#lgJump').value==='1' && document.querySelector('#lgHistory').textContent.includes('160 kg') && document.querySelector('.lgitem .w').value==='22.5'");
            await Expect(core,"backup readable","IG_BACKUP.prepare(JSON.parse(" + JsonString(File.ReadAllText(Path.Combine(Program.Home,"export.json"))) + ")).names.length===8");
            await Page(core,"detail.html?id=squat","document.querySelector('.studio-player') && document.querySelector('.atlas2')");
            await Export(core,"plcExport","svg","<svg");
            await Page(core,"nutrition.html","document.querySelector('#calcRes').textContent.includes('kcal')");
            await Page(core,"videos.html","document.querySelector('.vcard')");
            await Page(core,"glossary.html","document.querySelector('#glTerms .gl')");
            await Page(core,"evidence.html","document.querySelector('.evclaim')");
            await Page(core,"muscles.html","document.querySelectorAll('.mgcard').length===7");
            await Expect(core,"licenses","document.querySelector('.app-info details')");
            await core.ExecuteScriptAsync("document.querySelector('.app-info details').open=true");
            await Expect(core,"credits","document.querySelector('.app-info pre').textContent.includes('Apache License')");
            await core.ExecuteScriptAsync("document.querySelector('.app-tools button:nth-child(3)').click()");
            await Expect(core,"data management","location.hash==='#backup' && !!document.querySelector('#lgPick')");
        }
        File.WriteAllText(Path.Combine(Program.Home,Program.Test+".txt"), report.ToString());
    }

    static string JsonString(string value)
    {
        return "\"" + value.Replace("\\","\\\\").Replace("\"","\\\"").Replace("\n","\\n").Replace("\r","\\r") + "\"";
    }
}
