using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("铁引力")]
[assembly: AssemblyProduct("铁引力 · IRON GRAVITY")]
[assembly: AssemblyCompany("Iron Gravity")]
[assembly: AssemblyVersion("__VERSION__.0")]
[assembly: AssemblyFileVersion("__VERSION__.0")]

internal static class Program
{
    public const string Caption = "铁引力  ·  IRON GRAVITY";
    public const string Site = "https://app.iron-gravity.example/";
    public static readonly Dictionary<string, byte[]> Files = new Dictionary<string, byte[]>(StringComparer.Ordinal);
    public static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    public static string Home = Path.Combine(Local, "IronGravity");
    public static string Test;
    public static int Result;

    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr handle);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr handle, int cmd);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr handle);

    [STAThread]
    static int Main(string[] args)
    {
        Guid run;
        if (args.Length == 2 && (args[0] == "--check-write" || args[0] == "--check-read" || args[0] == "--check-import")
            && Guid.TryParseExact(args[1], "N", out run)) {
            Test = args[0];
            Home = Path.Combine(Local, "IronGravityBuild", "checks", run.ToString("N"));
        }
        bool first;
        using (var gate = new Mutex(true, @"Local\IronGravity.Desktop." + (Test == null ? "main" : args[1]), out first)) {
            if (!first) {
                foreach (Process app in Process.GetProcessesByName(Process.GetCurrentProcess().ProcessName)) {
                    if (app.Id == Process.GetCurrentProcess().Id || app.MainWindowHandle == IntPtr.Zero ||
                        !app.MainWindowTitle.StartsWith(Caption)) continue;
                    if (IsIconic(app.MainWindowHandle)) ShowWindow(app.MainWindowHandle, 9);
                    SetForegroundWindow(app.MainWindowHandle);
                    break;
                }
                return 0;
            }
            try {
                Directory.CreateDirectory(Home);
                using (var zip = new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("IronGravity.zip"))) {
                    foreach (ZipArchiveEntry entry in zip.Entries) {
                        using (var source = entry.Open())
                        using (var dest = new MemoryStream()) {
                            source.CopyTo(dest);
                            Files.Add(entry.FullName, dest.ToArray());
                        }
                    }
                }
                AppDomain.CurrentDomain.AssemblyResolve += ResolveWebView;
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
                Run(PrepareLoader());
            } catch (Exception ex) { Fail(ex); }
        }
        return Result;
    }

    static Assembly ResolveWebView(object sender, ResolveEventArgs args)
    {
        var name = new AssemblyName(args.Name).Name;
        if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
        return Assembly.Load(Files["lib/" + name + ".dll"]);
    }

    static string Digest(byte[] value)
    {
        using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(value)).Replace("-", "");
    }

    // Only the native loader needs a physical file. Everything else is served from the executable.
    static string PrepareLoader()
    {
        byte[] bytes = Files["lib/WebView2Loader.dll"];
        string hash = Digest(bytes);
        string folder = Path.Combine(Home, "Runtime", hash.Substring(0, 16));
        Directory.CreateDirectory(folder);
        string path = Path.Combine(folder, "WebView2Loader.dll");
        if (!File.Exists(path)) File.WriteAllBytes(path, bytes);
        if (Digest(File.ReadAllBytes(path)) != hash) throw new IOException("本机 WebView2 加载组件校验失败。");
        return folder;
    }

    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void Run(string folder)
    {
        CoreWebView2Environment.SetLoaderDllFolderPath(folder);
        Application.Run(new MainWindow());
    }

    public static void Fail(Exception ex)
    {
        Result = 1;
        if (Test != null) File.WriteAllText(Path.Combine(Home, Test + ".txt"), ex.ToString());
        else MessageBox.Show("铁引力无法继续运行，请确认系统安装了 Microsoft Edge WebView2 运行时。\n\n" +
            ex.GetBaseException().Message, Caption, MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
}

internal sealed class MainWindow : Form
{
    readonly WebView2 view = new WebView2();
    CoreWebView2 core;
    CoreWebView2Environment env;
    bool full;
    FormWindowState previousState;
    Rectangle normalBounds;
    readonly bool checking = Program.Test != null;
    const string AppUrl = Program.Site;

    public MainWindow()
    {
        Text = Program.Caption;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(14, 16, 19);
        StartPosition = FormStartPosition.CenterScreen;
        var area = Screen.PrimaryScreen.WorkingArea;
        ClientSize = new Size(Math.Min(1450, area.Width - 60), Math.Min(910, area.Height - 96));
        MinimumSize = new Size(530, 510);
        if (checking) { Opacity = 0; ShowInTaskbar = false; }
        else if (area.Width <= 1536 || area.Height <= 960) WindowState = FormWindowState.Maximized;
        view.Dock = DockStyle.Fill;
        view.DefaultBackgroundColor = BackColor;
        view.AllowExternalDrop = false;
        Controls.Add(view);
        Shown += Initialize;
    }

    async void Initialize(object sender, EventArgs args)
    {
        try {
            env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Home, Program.Test == "--check-import" ? "ImportProfile" : "UserData"), null);
            if (IsDisposed) return;
            await view.EnsureCoreWebView2Async(env);
            if (IsDisposed) return;
            core = view.CoreWebView2;
            var settings = core.Settings;
            settings.AreDevToolsEnabled = false;
            settings.IsStatusBarEnabled = false;
            settings.AreHostObjectsAllowed = false;
            settings.IsPasswordAutosaveEnabled = false;
            settings.IsGeneralAutofillEnabled = false;
            settings.IsBuiltInErrorPageEnabled = false;
            settings.AreBrowserAcceleratorKeysEnabled = false;
            core.AddWebResourceRequestedFilter(AppUrl + "*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += Serve;
            core.NavigationStarting += (s, e) => {
                if (IsOwn(e.Uri)) return;
                e.Cancel = true;
                if (e.IsUserInitiated) External(e.Uri);
            };
            core.NewWindowRequested += (s, e) => {
                e.Handled = true;
                if (IsOwn(e.Uri)) core.Navigate(e.Uri);
                else if (e.IsUserInitiated) External(e.Uri);
            };
            core.PermissionRequested += (s,e) => e.State = CoreWebView2PermissionState.Deny;
            core.DownloadStarting += (s,e) => e.Cancel = true;
            core.WebMessageReceived += Receive;
            core.DocumentTitleChanged += (s,e) => Text = Program.Caption + "    /    " + core.DocumentTitle.Split('·')[0].Trim();
            core.ContainsFullScreenElementChanged += (s,e) => Fullscreen(core.ContainsFullScreenElement);
            if (checking) {
                try { await Verify.Run(core); }
                catch (Exception ex) { Program.Fail(ex); }
                Close();
            } else {
                core.Navigate(AppUrl + "index.html");
                view.Focus();
            }
        } catch (Exception ex) {
            if (IsDisposed) return;
            Program.Fail(ex);
            Close();
        }
    }

    static bool IsOwn(string url) { return url.StartsWith(AppUrl, StringComparison.OrdinalIgnoreCase); }

    static void External(string url)
    {
        Uri parsed;
        if (!Uri.TryCreate(url, UriKind.Absolute, out parsed) || (parsed.Scheme != "https" && parsed.Scheme != "http")) return;
        try { Process.Start(new ProcessStartInfo(parsed.AbsoluteUri) { UseShellExecute = true }); }
        catch (Exception ex) { MessageBox.Show(ex.Message, Program.Caption); }
    }

    static string Mime(string path)
    {
        switch (Path.GetExtension(path)) {
            case ".html": return "text/html; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".js": return "text/javascript; charset=utf-8";
            case ".json": return "application/json";
            case ".png": return "image/png";
            case ".jpg": return "image/jpeg";
            case ".svg": return "image/svg+xml";
            default: return "text/plain; charset=utf-8";
        }
    }

    void Serve(object sender, CoreWebView2WebResourceRequestedEventArgs e)
    {
        var path = new Uri(e.Request.Uri).AbsolutePath.TrimStart('/');
        if (path.Length == 0) path = "index.html";
        byte[] bytes;
        if (Program.Files.TryGetValue("site/" + path, out bytes)) {
            e.Response = env.CreateWebResourceResponse(new MemoryStream(bytes, false), 200, "OK",
                "Content-Type: " + Mime(path) + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff");
        } else {
            e.Response = env.CreateWebResourceResponse(null, 404, "Not Found", "Content-Type: text/plain");
        }
    }

    void Fullscreen(bool enter)
    {
        if (enter == full) return;
        full = enter;
        if (enter) {
            previousState = WindowState;
            WindowState = FormWindowState.Normal;
            normalBounds = Bounds;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = Screen.FromControl(this).Bounds;
        } else {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = normalBounds;
            WindowState = previousState;
        }
    }

    void Receive(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!IsOwn(e.Source)) return;
        string message;
        try { message = e.TryGetWebMessageAsString(); }
        catch (ArgumentException) { return; }
        if (message == "fullscreen") { Fullscreen(!full); return; }
        string[] parts = message.Split(new char[] { '|' }, 3);
        if (parts.Length != 3 || parts[0] != "save") return;
        string name = parts[1];
        if (!System.Text.RegularExpressions.Regex.IsMatch(name,
            @"\A(?:iron-gravity-backup-[0-9-]+\.json|iron-gravity-log-[0-9-]+\.csv|[a-zA-Z0-9-]+-iron-gravity\.svg)\z")) return;
        BeginInvoke(new Action(() => SaveExport(name, parts[2])));
    }

    void SaveExport(string name, string encoded)
    {
        string ext = Path.GetExtension(name);
        string kind = ext == ".json" ? "backup" : "file";
        try {
            var bytes = Convert.FromBase64String(encoded);
            var target = Path.Combine(Program.Home, "export" + ext);
            if (!checking) {
                using (var dialog = new SaveFileDialog()) {
                    dialog.FileName = name;
                    dialog.Title = "保存到电脑";
                    dialog.DefaultExt = ext.Substring(1);
                    dialog.Filter = ext.Substring(1).ToUpperInvariant() + " 文件|*" + ext;
                    dialog.OverwritePrompt = true;
                    if (dialog.ShowDialog(this) != DialogResult.OK) {
                        core.PostWebMessageAsString(kind + "-canceled");
                        return;
                    }
                    if (!String.Equals(Path.GetExtension(dialog.FileName), ext, StringComparison.OrdinalIgnoreCase)) {
                        MessageBox.Show("请保留文件扩展名 " + ext, Program.Caption);
                        core.PostWebMessageAsString(kind + "-canceled");
                        return;
                    }
                    target = dialog.FileName;
                }
            }
            File.WriteAllBytes(target, bytes);
            core.PostWebMessageAsString(kind + "-saved");
        } catch (Exception ex) {
            if (checking) throw;
            MessageBox.Show("文件未能保存。\n" + ex.Message, Program.Caption);
            core.PostWebMessageAsString(kind + "-failed");
        }
    }
}
