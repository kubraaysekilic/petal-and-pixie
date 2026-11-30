using System;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace PetalPixie
{
    internal static class Program
    {
        internal static string DataDirectory;
        internal static string SiteDirectory;
        internal static string NativeDirectory;

        [STAThread]
        private static int Main(string[] args)
        {
            string report = Option(args, "--verify-to");
            DataDirectory = Path.GetFullPath(Option(args, "--data-dir") ??
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "PetalPixie-data"));
            AppDomain.CurrentDomain.AssemblyResolve += ResolveLibrary;
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try
            {
                Directory.CreateDirectory(DataDirectory);
                bool first;
                string name = "Local\\PetalPixie-" + Hash(System.Text.Encoding.UTF8.GetBytes(DataDirectory)).Substring(0, 20);
                using (var instance = new Mutex(true, name, out first))
                {
                    if (!first)
                    {
                        MessageBox.Show("Oyun zaten açık. Görev çubuğundaki Petal & Pixie penceresine geçebilirsin.", "Petal & Pixie");
                        return 0;
                    }
                    try
                    {
                        PrepareFiles();
                        if (report != null)
                        {
                            string runtime = CheckRuntime();
                            File.WriteAllText(report, "PASS\r\nPayload SHA256: " + BuildInfo.PayloadHash +
                                "\r\nEmbedded site files: " + BuildInfo.FileCount + "\r\nWebView2: " + runtime + "\r\n");
                            return 0;
                        }
                        RunWindow();
                        return 0;
                    }
                    finally { instance.ReleaseMutex(); }
                }
            }
            catch (Exception ex)
            {
                try { File.WriteAllText(Path.Combine(DataDirectory, "startup-error.txt"), ex.ToString()); } catch { }
                if (report != null) { File.WriteAllText(report, "FAIL\r\n" + ex); return 1; }
                MessageBox.Show("Oyun açılamadı. Dosyayı Belgeler veya İndirilenler gibi yazılabilir bir klasörde çalıştır. " +
                    "Microsoft Edge WebView2 Runtime yüklü olmalı. Ayrıntılar: PetalPixie-data/startup-error.txt", "Petal & Pixie",
                    MessageBoxButtons.OK, MessageBoxIcon.Information);
                return 1;
            }
        }

        private static string Option(string[] args, string name)
        {
            int i = Array.IndexOf(args, name);
            return i >= 0 && i + 1 < args.Length ? args[i + 1] : null;
        }

        private static Assembly ResolveLibrary(object sender, ResolveEventArgs args)
        {
            string name = new AssemblyName(args.Name).Name;
            if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
            return Assembly.Load(ReadResource("Petal." + name + ".dll"));
        }

        private static byte[] ReadResource(string name)
        {
            using (Stream input = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
            {
                if (input == null) throw new InvalidDataException("Missing embedded resource: " + name);
                using (var output = new MemoryStream()) { input.CopyTo(output); return output.ToArray(); }
            }
        }

        private static string Hash(byte[] bytes)
        {
            using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-", "").ToLowerInvariant();
        }

        private static void WriteAsset(string path, byte[] bytes)
        {
            if (File.Exists(path) && Hash(File.ReadAllBytes(path)) == Hash(bytes)) return;
            Directory.CreateDirectory(Path.GetDirectoryName(path));
            File.WriteAllBytes(path, bytes);
        }

        private static void PrepareFiles()
        {
            byte[] payload = ReadResource("Petal.Payload.zip");
            if (Hash(payload) != BuildInfo.PayloadHash) throw new InvalidDataException("Payload integrity check failed.");
            string cache = Path.Combine(DataDirectory, "cache", BuildInfo.PayloadHash.Substring(0, 16));
            SiteDirectory = Path.Combine(cache, "site");
            NativeDirectory = Path.Combine(cache, "native");
            string prefix = Path.GetFullPath(SiteDirectory) + Path.DirectorySeparatorChar;
            int count = 0;
            using (var archive = new ZipArchive(new MemoryStream(payload), ZipArchiveMode.Read))
            {
                foreach (var entry in archive.Entries)
                {
                    if (String.IsNullOrEmpty(entry.Name)) continue;
                    string destination = Path.GetFullPath(Path.Combine(SiteDirectory, entry.FullName));
                    if (!destination.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
                        throw new InvalidDataException("Invalid asset path.");
                    using (var input = entry.Open())
                    using (var output = new MemoryStream()) { input.CopyTo(output); WriteAsset(destination, output.ToArray()); }
                    count++;
                }
            }
            if (count != BuildInfo.FileCount || !File.Exists(Path.Combine(SiteDirectory, "index.html")))
                throw new InvalidDataException("Incomplete game payload.");
            WriteAsset(Path.Combine(NativeDirectory, "WebView2Loader.dll"), ReadResource("Petal.WebView2Loader.dll"));
            WriteAsset(Path.Combine(DataDirectory, "WebView2-LICENSE.txt"), ReadResource("Petal.WebView2-LICENSE.txt"));
            WriteAsset(Path.Combine(DataDirectory, "WebView2-NOTICE.txt"), ReadResource("Petal.WebView2-NOTICE.txt"));
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        private static string CheckRuntime()
        {
            CoreWebView2Environment.SetLoaderDllFolderPath(NativeDirectory);
            return CoreWebView2Environment.GetAvailableBrowserVersionString();
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        private static void RunWindow()
        {
            CheckRuntime();
            using (var window = new GameWindow()) Application.Run(window);
        }
    }

    internal sealed class GameWindow : Form
    {
        private readonly WebView2 web;
        private readonly Label loading;
        private const string Host = "petal-pixie.local";
        internal GameWindow()
        {
            Text = "Petal & Pixie";
            ClientSize = new Size(1280, 850);
            MinimumSize = new Size(400, 580);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(233, 236, 218);
            Icon = Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location);
            web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor, AllowExternalDrop = false };
            loading = new Label { Dock = DockStyle.Fill, Text = "Bahçen açılıyor…", TextAlign = ContentAlignment.MiddleCenter,
                Font = new Font("Georgia", 20), ForeColor = Color.FromArgb(69, 99, 79) };
            Controls.Add(web);
            Controls.Add(loading);
            Shown += InitializeWebView;
            FormClosed += delegate { web.Dispose(); };
        }

        private async void InitializeWebView(object sender, EventArgs args)
        {
            try
            {
                var options = new CoreWebView2EnvironmentOptions();
                options.Language = "tr-TR";
                var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.DataDirectory, "profile"), options);
                await web.EnsureCoreWebView2Async(environment);
                var core = web.CoreWebView2;
                core.SetVirtualHostNameToFolderMapping(Host, Program.SiteDirectory, CoreWebView2HostResourceAccessKind.Deny);
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.IsWebMessageEnabled = false;
                core.Settings.IsPasswordAutosaveEnabled = false;
                core.Settings.IsGeneralAutofillEnabled = false;
                core.NewWindowRequested += delegate(object s, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled = true; };
                core.PermissionRequested += delegate(object s, CoreWebView2PermissionRequestedEventArgs e) { e.State = CoreWebView2PermissionState.Deny; };
                core.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs e)
                {
                    if (e.Uri.StartsWith("blob:https://" + Host + "/", StringComparison.Ordinal)) return;
                    Uri uri;
                    if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out uri) || uri.Scheme != "https" || uri.Host != Host) e.Cancel = true;
                };
                core.DownloadStarting += DownloadSave;
                core.NavigationCompleted += delegate(object s, CoreWebView2NavigationCompletedEventArgs e)
                {
                    if (e.IsSuccess) { loading.Visible = false; web.Focus(); }
                    else { loading.Text = "Bahçe yüklenemedi. Oyunu kapatıp tekrar aç."; }
                };
                core.Navigate("https://" + Host + "/index.html");
            }
            catch (Exception ex)
            {
                if (IsDisposed) return;
                File.WriteAllText(Path.Combine(Program.DataDirectory, "startup-error.txt"), ex.ToString());
                loading.Text = "Bahçe açılamadı.\nMicrosoft Edge WebView2 Runtime yüklü olmalı.";
            }
        }

        private void DownloadSave(object sender, CoreWebView2DownloadStartingEventArgs e)
        {
            if (!e.DownloadOperation.Uri.StartsWith("blob:https://" + Host + "/", StringComparison.Ordinal))
            { e.Cancel = true; return; }
            using (var picker = new SaveFileDialog())
            {
                picker.Title = "Bahçenin yedeğini kaydet";
                picker.Filter = "Oyun yedeği (*.json)|*.json";
                picker.DefaultExt = "json";
                picker.FileName = Path.GetFileName(e.ResultFilePath);
                picker.OverwritePrompt = true;
                if (picker.ShowDialog(this) != DialogResult.OK) { e.Cancel = true; return; }
                e.ResultFilePath = picker.FileName;
                e.Handled = true;
            }
        }
    }
}
