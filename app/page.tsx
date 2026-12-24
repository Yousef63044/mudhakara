import Link from 'next/link';
import { Logo } from '@/components/shell';
import { ThemeToggle } from '@/components/theme-toggle';
import { DemoButton } from '@/components/demo-button';
import {
  IconBook, IconChart, IconClipboard, IconClock, IconExam, IconFlame, IconSpark, IconTarget,
} from '@/components/icons';

const FEATURES = [
  {
    icon: IconExam,
    title: 'عدّاد تنازلي لأقرب امتحان',
    text: 'الأيام والساعات والدقائق أمامك في لوحة واحدة، فلا تفاجئك ورقة الامتحان.',
  },
  {
    icon: IconClock,
    title: 'ساعات مذاكرة لكل مقرر',
    text: 'سجّل كل جلسة بدقائقها ومستوى تركيزك، وشاهد أين تذهب ساعاتك فعلًا.',
  },
  {
    icon: IconClipboard,
    title: 'واجبات على لوحة',
    text: 'ثلاثة أعمدة: في الانتظار، قيد التنفيذ، منجز. اسحب الواجب أو حرّكه بزر واحد.',
  },
  {
    icon: IconBook,
    title: 'مقررات بهويّتها',
    text: 'لون وكود وأستاذ وساعات مستهدفة، مع حلقة تقدّم تقيس ما أنجزته من كل مقرر.',
  },
  {
    icon: IconFlame,
    title: 'سلسلة أيام متواصلة',
    text: 'يوم واحد من المذاكرة يكفي للحفاظ على السلسلة. العادات أهم من الجلسات الطويلة.',
  },
  {
    icon: IconTarget,
    title: 'مبني على API حقيقي',
    text: 'كل صفحة تقرأ وتكتب عبر REST API، والبيانات في PostgreSQL. لا شيء مُخزَّن في المتصفح.',
  },
];

const STEPS = [
  { n: '١', title: 'أنشئ حسابك', text: 'اسم وبريد وكلمة مرور. الجلسة تُحفظ في كوكي آمن ولا تُخزَّن كلمة المرور أبدًا كنص.' },
  { n: '٢', title: 'أضف مقرراتك', text: 'خمس دقائق تكفي لإدخال الفصل كاملًا: المقررات، مواعيد الامتحانات، والواجبات القادمة.' },
  { n: '٣', title: 'ذاكر وسجّل', text: 'كل جلسة تُضاف إلى رصيد المقرر، ولوحة التحكم تحسب أسبوعك وسلسلتك تلقائيًا.' },
];

const STACK = ['Next.js 15 · App Router', 'React 19', 'TypeScript', 'PostgreSQL', 'REST API', 'CSS بلا أطر'];

export default function LandingPage() {
  return (
    <div className="landing">
      <header className="landing-header">
        <div className="container between">
          <Link href="/" aria-label="مُذاكرة — الصفحة الرئيسية">
            <Logo />
          </Link>
          <nav className="landing-nav" aria-label="روابط الصفحة">
            <a href="#features">المزايا</a>
            <a href="#how">كيف يعمل</a>
            <a href="#stack">التقنيات</a>
          </nav>
          <div className="row gap-8">
            <ThemeToggle />
            <Link href="/login" className="btn btn-ghost btn-sm">تسجيل الدخول</Link>
            <Link href="/register" className="btn btn-primary btn-sm">ابدأ الآن</Link>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="hero-glow" aria-hidden />
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="chip chip-line hero-chip">
              <IconSpark size={15} />
              مشروع تخرّج · Next.js + PostgreSQL
            </span>
            <h1>
              فصلُك الدراسي
              <br />
              <span className="hero-accent">مرتّب، لا مُتراكم.</span>
            </h1>
            <p className="hero-lead">
              مُذاكرة يجمع مقرراتك وامتحاناتك وواجباتك في لوحة واحدة، ويحسب لك ما بقي حتى أقرب امتحان
              بالثانية، ويسجّل ساعات مذاكرتك لكل مقرر. عربي بالكامل، من اليمين إلى اليسار.
            </p>
            <div className="hero-actions">
              <DemoButton className="btn btn-primary btn-lg">جرّب الحساب التجريبي</DemoButton>
              <Link href="/register" className="btn btn-lg">أنشئ حسابًا</Link>
            </div>
            <ul className="hero-points">
              <li>لا إعداد لقاعدة بيانات للنسخة المحلية</li>
              <li>واجهة عربية RTL بالكامل</li>
              <li>يعمل على الهاتف والكمبيوتر</li>
            </ul>
          </div>

          <div className="hero-visual">
            <div className="browser-frame">
              <div className="browser-bar">
                <span className="dot dot-r" />
                <span className="dot dot-y" />
                <span className="dot dot-g" />
                <span className="browser-url num">mudhakara / dashboard</span>
              </div>
              <img
                src="/screenshots/hero-detail.png"
                alt="لوحة تحكم مُذاكرة: عدّاد تنازلي لأقرب امتحان مع المقرر والمكان والوزن"
                width={1400}
                height={840}
                className="browser-shot browser-shot-detail"
              />
            </div>
            <div className="floating-card floating-2">
              <span className="tiny muted">هذا الأسبوع</span>
              <strong className="num">14 س 45 د</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="features">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">المزايا</span>
            <h2>كل ما يحتاجه فصلٌ جامعي، في مكان واحد</h2>
            <p className="muted">صُمّم لطالب حقيقي: قليل الكلام، كثير العمل، ولا وقت لضبط إعدادات معقّدة.</p>
          </div>
          <div className="feature-grid">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <article className="feature-card" key={title}>
                <span className="feature-icon"><Icon size={22} /></span>
                <h3>{title}</h3>
                <p className="muted small">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tint" id="how">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">كيف يعمل</span>
            <h2>ثلاث خطوات، ثم اتركه يعمل</h2>
          </div>
          <ol className="steps">
            {STEPS.map((step) => (
              <li className="step" key={step.n}>
                <span className="step-n">{step.n}</span>
                <h3>{step.title}</h3>
                <p className="muted small">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" id="stack">
        <div className="container stack-block">
          <div>
            <span className="eyebrow">التقنيات</span>
            <h2>مبني بأدوات يستخدمها الفريق الحقيقي</h2>
            <p className="muted" style={{ marginTop: 10, maxWidth: 560 }}>
              واجهة Next.js مع مكوّنات خادم وواجهة عميل، وطبقة API من مسارات REST محمية بجلسات،
              وقاعدة بيانات PostgreSQL بمخطّط علائقي كامل. الكود مفتوح في المستودع مع خطوات التشغيل.
            </p>
            <div className="stack-chips">
              {STACK.map((item) => <span className="chip chip-line" key={item}>{item}</span>)}
            </div>
          </div>
          <div className="stack-card">
            <div className="row gap-10" style={{ marginBottom: 14 }}>
              <IconChart size={20} />
              <strong>جدول واحد لكل شيء مهم</strong>
            </div>
            <ul className="stack-list">
              <li><span className="num">6</span> جداول: المستخدمون، الجلسات، المقررات، الامتحانات، الواجبات، وجلسات المذاكرة</li>
              <li><span className="num">14</span> نقطة API: قراءة وكتابة لكل كيان مع تحقّق من الصلاحيات</li>
              <li><span className="num">0</span> خدمات مدفوعة أو مفاتيح سرية مطلوبة للتشغيل</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-inner">
          <div>
            <h2>جاهز لترتيب فصلك؟</h2>
            <p className="muted small">الحساب التجريبي جاهز بفصل كامل: ٥ مقررات، ٤ امتحانات، وثلاثة أسابيع من الساعات.</p>
          </div>
          <div className="row gap-10 wrap">
            <DemoButton className="btn btn-primary btn-lg">جرّب الآن</DemoButton>
            <Link href="/register" className="btn btn-lg">إنشاء حساب</Link>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="container between wrap gap-16">
          <div className="row gap-12">
            <Logo compact />
            <span className="small muted">مُذاكرة — مشروع ويب متكامل من إعداد يوسف أحمد.</span>
          </div>
          <div className="row gap-16 small muted">
            <Link href="/login">تسجيل الدخول</Link>
            <Link href="/register">حساب جديد</Link>
            <a href="https://nextjs.org" target="_blank" rel="noreferrer">Next.js</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
