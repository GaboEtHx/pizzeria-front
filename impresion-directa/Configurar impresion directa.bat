@echo off
rem Configura la impresion directa en la PC de caja. Basta con copiar este archivo a esa PC.
rem Antes instala el driver de la ticketera y dejala conectada y encendida.
rem No necesita permisos de administrador. Se puede abrir de nuevo para cambiar de impresora.
setlocal EnableExtensions DisableDelayedExpansion
title Impresion directa - Pizzeria Gabriel
set "DESTINO=%LOCALAPPDATA%\PizzeriaGabriel"
set "EXE=%DESTINO%\ImpresionDirecta.exe"
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo No se encontro .NET Framework 4 en esta computadora.
  goto error
)

echo.
echo  IMPRESION DIRECTA - PIZZERIA GABRIEL
echo.
echo  Paso 1 de 3. Impresoras instaladas en esta PC:
echo.
set "TOTAL=0"
set "TM="
for /f "usebackq delims=" %%p in (`powershell -NoProfile -Command "Get-Printer | Sort-Object @{Expression={$_.Name -notmatch 'TM-'}},Name | ForEach-Object { $_.Name }"`) do call :agregar "%%p"
echo.
if "%TOTAL%"=="0" (
  echo  No hay impresoras instaladas. Instala el driver y vuelve a abrir este archivo.
  goto error
)
if not defined TM (
  echo  OJO: no aparece ninguna ticketera EPSON TM. Si es la que vas a usar, cierra
  echo  esta ventana, instala su driver, conectala y vuelve a abrir este archivo.
  echo.
)

:elegir
set "N="
set /p "N= Escribe el numero de la impresora de boletas y pulsa Enter: "
if not defined N goto elegir
set "N=%N:"=%"
set "IMPRESORA="
for /l %%i in (1,1,%TOTAL%) do if "%%i"=="%N%" call set "IMPRESORA=%%P%%i%%"
if not defined IMPRESORA (
  echo  Ese numero no esta en la lista.
  goto elegir
)

echo.
echo  Paso 2 de 3. Dejando como predeterminada: %IMPRESORA%
rem Evita que Windows cambie sola la impresora predeterminada
reg add "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Windows" /v LegacyDefaultPrinterMode /t REG_DWORD /d 1 /f >nul
start "" /wait rundll32 printui.dll,PrintUIEntry /y /q /n "%IMPRESORA%"
set "ACTUAL="
for /f "usebackq delims=" %%p in (`powershell -NoProfile -Command "(Get-CimInstance Win32_Printer -Filter 'Default=TRUE').Name"`) do set "ACTUAL=%%p"
if /i not "%ACTUAL%"=="%IMPRESORA%" (
  echo  Windows no la acepto como predeterminada. Hazlo en Configuracion, Impresoras,
  echo  y vuelve a abrir este archivo.
  goto error
)

echo.
echo  Paso 3 de 3. Instalando la impresion directa...
if not exist "%DESTINO%" mkdir "%DESTINO%"
taskkill /im ImpresionDirecta.exe /f >nul 2>nul
timeout /t 1 /nobreak >nul
rem El programa va al final de este archivo, despues de la marca
set "LINEA="
for /f "delims=:" %%n in ('findstr /n /b /c:"::PROGRAMA" "%~f0"') do set "LINEA=%%n"
more +%LINEA% "%~f0" > "%DESTINO%\ImpresionDirecta.cs"
"%CSC%" /nologo /target:winexe /optimize /r:System.Drawing.dll /out:"%EXE%" "%DESTINO%\ImpresionDirecta.cs"
if errorlevel 1 goto error
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v PizzeriaImpresionDirecta /t REG_SZ /d "\"%EXE%\"" /f >nul
if errorlevel 1 goto error
start "" "%EXE%"
start "" /wait "%EXE%" /prueba
if errorlevel 1 (
  echo.
  echo  Quedo instalada, pero la impresora no acepto el ticket de prueba.
  echo  Revisa que este encendida, con papel y conectada.
  goto error
)

echo.
echo  LISTO. Debe haber salido un ticket de prueba.
echo  Si no salio, revisa el cable, el papel y que la impresora este encendida.
echo.
echo  La impresion directa se abrira sola al encender la PC.
echo  La primera vez que pulses Imprimir en la web, elige Permitir si el navegador lo pide.
echo.
pause
exit /b 0

:agregar
set /a TOTAL+=1
set "P%TOTAL%=%~1"
echo    %TOTAL%. %~1
echo "%~1" | findstr /i /c:"TM-" >nul && set "TM=1"
exit /b 0

:error
echo.
echo  No se completo la configuracion.
echo.
pause
exit /b 1

::PROGRAMA
// Impresion directa - Pizzeria Gabriel
// Recibe los tickets de la web en esta misma PC y los manda a la impresora predeterminada de Windows.
// Solo escucha en 127.0.0.1 (nadie de la red puede usarlo) y solo acepta pedidos de la web de la pizzeria.
// Este mismo .bat lo compila con el compilador que ya trae Windows (C# 5 y solo ASCII).
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Printing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

static class ImpresionDirecta
{
    const int Puerto = 9177;
    const int MaximoBytes = 8 * 1024 * 1024;
    static readonly string[] Webs = { "https://pizzeria-gabriel.vercel.app", "http://localhost:5173" };

    static int Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "/prueba") return Prueba();
        var servidor = new TcpListener(IPAddress.Loopback, Puerto);
        try { servidor.Start(); }
        catch (SocketException) { return 0; } // ya esta abierto
        while (true)
        {
            TcpClient cliente;
            try { cliente = servidor.AcceptTcpClient(); }
            catch (SocketException) { continue; }
            ThreadPool.QueueUserWorkItem(delegate
            {
                try { using (cliente) Atender(cliente); }
                catch (Exception) { } // el navegador corto la conexion
            });
        }
    }

    /// <summary>Ticket corto para comprobar la impresora. Devuelve 0 si Windows lo acepto.</summary>
    static int Prueba()
    {
        try
        {
            string nombre = Predeterminada();
            if (nombre == "") return 1;
            string hora = DateTime.Now.ToString("dd/MM/yyyy HH:mm", System.Globalization.CultureInfo.InvariantCulture);
            if (EsDeTickets(nombre))
            {
                // ESC @ reinicia, ESC a 1 centra, GS V 66 0 avanza y corta
                ImprimirTicket(nombre, Encoding.ASCII.GetBytes("\x1B@\x1B" + "a\x01PIZZERIA GABRIEL\nImpresion directa lista\n" + hora + "\n\x1DVB\0"));
                return 0;
            }
            using (var img = new Bitmap(576, 160))
            using (var g = Graphics.FromImage(img))
            using (var letra = new Font("Arial", 28, GraphicsUnit.Pixel))
            using (var png = new MemoryStream())
            {
                g.Clear(Color.White);
                g.DrawString("PIZZERIA GABRIEL\nImpresion directa lista\n" + hora, letra, Brushes.Black, 20, 20);
                img.Save(png, System.Drawing.Imaging.ImageFormat.Png);
                ImprimirImagen(nombre, png.ToArray());
            }
            return 0;
        }
        catch (Exception) { return 1; }
    }

    static void Atender(TcpClient cliente)
    {
        cliente.ReceiveTimeout = cliente.SendTimeout = 10000;
        var red = cliente.GetStream();
        var linea = LeerLinea(red).Split(' ');
        var cab = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        for (string l; (l = LeerLinea(red)) != "";)
        {
            int i = l.IndexOf(':');
            if (i > 0) cab[l.Substring(0, i)] = l.Substring(i + 1).Trim();
        }
        if (linea.Length < 2) return;

        string origen, host;
        cab.TryGetValue("Origin", out origen);
        cab.TryGetValue("Host", out host);
        if (Array.IndexOf(Webs, origen) < 0 || host != "127.0.0.1:" + Puerto)
        {
            Responder(red, 403, "text/plain", "No autorizado", null);
            return;
        }
        string metodo = linea[0], ruta = linea[1];
        try
        {
            if (metodo == "OPTIONS") Responder(red, 204, "text/plain", "", origen);
            else if (metodo == "GET" && ruta == "/estado")
            {
                string nombre = Predeterminada();
                Responder(red, 200, "application/json", "{\"impresora\":\"" + nombre.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\",\"tickets\":" + (EsDeTickets(nombre) ? "true" : "false") + "}", origen);
            }
            else if (metodo == "POST" && (ruta == "/imprimir/ticket" || ruta == "/imprimir/imagen"))
            {
                int largo;
                string texto;
                if (!cab.TryGetValue("Content-Length", out texto) || !int.TryParse(texto, out largo) || largo <= 0 || largo > MaximoBytes) throw new Exception("Ticket vacio o demasiado grande");
                var datos = new byte[largo];
                for (int n = 0; n < largo;)
                {
                    int k = red.Read(datos, n, largo - n);
                    if (k <= 0) return;
                    n += k;
                }
                string nombre = Predeterminada();
                if (nombre == "") throw new Exception("Windows no tiene una impresora predeterminada");
                if (ruta == "/imprimir/ticket")
                {
                    if (!EsDeTickets(nombre)) throw new Exception("Cambio la impresora predeterminada. Vuelve a pulsar Imprimir");
                    ImprimirTicket(nombre, datos);
                }
                else ImprimirImagen(nombre, datos);
                Responder(red, 200, "text/plain", "ok", origen);
            }
            else Responder(red, 404, "text/plain", "No existe", origen);
        }
        catch (IOException) { throw; }
        catch (Exception e) { Responder(red, 500, "text/plain", e.Message, origen); }
    }

    static string LeerLinea(Stream s)
    {
        var sb = new StringBuilder();
        for (int b; (b = s.ReadByte()) >= 0 && b != '\n';)
        {
            if (b != '\r') sb.Append((char)b);
            if (sb.Length > 8192) throw new IOException();
        }
        return sb.ToString();
    }

    static void Responder(Stream s, int codigo, string tipo, string cuerpo, string origen)
    {
        var datos = Encoding.UTF8.GetBytes(cuerpo);
        var c = "HTTP/1.1 " + codigo + " X\r\nContent-Type: " + tipo + "; charset=utf-8\r\nContent-Length: " + datos.Length + "\r\nConnection: close\r\nCache-Control: no-store\r\n";
        if (origen != null)
            c += "Access-Control-Allow-Origin: " + origen + "\r\nVary: Origin\r\nAccess-Control-Allow-Methods: GET, POST\r\nAccess-Control-Allow-Headers: Content-Type\r\nAccess-Control-Allow-Private-Network: true\r\n";
        var cabecera = Encoding.ASCII.GetBytes(c + "\r\n");
        s.Write(cabecera, 0, cabecera.Length);
        s.Write(datos, 0, datos.Length);
        s.Flush();
    }

    static string Predeterminada()
    {
        var p = new PrinterSettings();
        return p.IsValid ? p.PrinterName : "";
    }

    /// <summary>Las Epson TM entienden ordenes directas (ESC/POS): salen mas nitidas y cortan al final del ticket.</summary>
    static bool EsDeTickets(string nombre)
    {
        return Regex.IsMatch(nombre, @"\bTM-", RegexOptions.IgnoreCase);
    }

    /// <summary>Cualquier otra impresora: el ticket va como imagen de 72 mm de ancho.</summary>
    static void ImprimirImagen(string nombre, byte[] png)
    {
        using (var img = new Bitmap(new MemoryStream(png)))
        using (var doc = new PrintDocument())
        {
            doc.PrinterSettings.PrinterName = nombre;
            doc.PrintController = new StandardPrintController(); // sin ventana de "Imprimiendo..."
            doc.DocumentName = "Boleta";
            int y = 0;
            doc.PrintPage += delegate(object o, PrintPageEventArgs e)
            {
                e.Graphics.PageUnit = GraphicsUnit.Millimeter;
                const float ancho = 72f;
                float mmPorPunto = ancho / img.Width;
                float altoUtil = e.PageSettings.PrintableArea.Height * 0.254f - 2f;
                int filas = Math.Min(img.Height - y, Math.Max(1, (int)(altoUtil / mmPorPunto)));
                e.Graphics.DrawImage(img, new RectangleF(0, 0, ancho, filas * mmPorPunto), new RectangleF(0, y, img.Width, filas), GraphicsUnit.Pixel);
                y += filas;
                e.HasMorePages = y < img.Height;
            };
            doc.Print();
        }
    }

    static void ImprimirTicket(string nombre, byte[] datos)
    {
        IntPtr imp;
        if (!OpenPrinter(nombre, out imp, IntPtr.Zero)) throw Falla();
        try
        {
            var info = new DocInfo { Nombre = "Boleta", Tipo = "RAW" };
            if (StartDocPrinter(imp, 1, info) == 0) throw Falla();
            try
            {
                int escritos;
                if (!StartPagePrinter(imp) || !WritePrinter(imp, datos, datos.Length, out escritos) || escritos != datos.Length) throw Falla();
                EndPagePrinter(imp);
            }
            finally { EndDocPrinter(imp); }
        }
        finally { ClosePrinter(imp); }
    }

    static Exception Falla()
    {
        return new Exception("La impresora no acepto el ticket: " + new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error()).Message);
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    class DocInfo
    {
        [MarshalAs(UnmanagedType.LPWStr)] public string Nombre;
        [MarshalAs(UnmanagedType.LPWStr)] public string Salida;
        [MarshalAs(UnmanagedType.LPWStr)] public string Tipo;
    }
    [DllImport("winspool.drv", EntryPoint = "OpenPrinterW", SetLastError = true, CharSet = CharSet.Unicode)]
    static extern bool OpenPrinter(string nombre, out IntPtr impresora, IntPtr opciones);
    [DllImport("winspool.drv", SetLastError = true)]
    static extern bool ClosePrinter(IntPtr impresora);
    [DllImport("winspool.drv", EntryPoint = "StartDocPrinterW", SetLastError = true, CharSet = CharSet.Unicode)]
    static extern int StartDocPrinter(IntPtr impresora, int nivel, [In, MarshalAs(UnmanagedType.LPStruct)] DocInfo info);
    [DllImport("winspool.drv", SetLastError = true)]
    static extern bool EndDocPrinter(IntPtr impresora);
    [DllImport("winspool.drv", SetLastError = true)]
    static extern bool StartPagePrinter(IntPtr impresora);
    [DllImport("winspool.drv", SetLastError = true)]
    static extern bool EndPagePrinter(IntPtr impresora);
    [DllImport("winspool.drv", SetLastError = true)]
    static extern bool WritePrinter(IntPtr impresora, byte[] datos, int cuantos, out int escritos);
}
