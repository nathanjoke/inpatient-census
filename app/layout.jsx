import './globals.css';

export const metadata = {
  title: 'Inpatient Census | Medical Male Ward 428 & 430',
  description: 'ยอดผู้ป่วยรับเข้าในวอร์ดอายุรกรรมชาย 428 และ 430 · โรงพยาบาลหาดใหญ่',
  robots: { index: false, follow: false }
};

export const viewport = { width: 'device-width', initialScale: 1 };

const themeBoot = `try{if(localStorage.getItem('inpatient_census_theme_v1')==='dark')document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Prompt:wght@500;600;700&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body>
        {children}
        <div id="modalRoot"></div>
        <div id="toastRoot"></div>
        <div id="printRoot"></div>
      </body>
    </html>
  );
}
