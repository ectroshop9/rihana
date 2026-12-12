export const metadata = {
  title: "سياسة الخصوصية | ريحانة للصحة والجمال",
  description: "سياسة الخصوصية الخاصة بمتجر ريحانة للصحة والجمال",
};

export default function PrivacyPolicyPage() {
  return (
    <main dir="rtl" className="max-w-3xl mx-auto px-6 py-12 text-gray-800 leading-relaxed">
      <h1 className="text-3xl font-bold mb-2">سياسة الخصوصية</h1>
      <p className="text-sm text-gray-500 mb-8">
        متجر ريحانة للصحة والجمال — آخر تحديث: ديسمبر 2026
      </p>

      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold mb-2">1. المعلومات التي نجمعها</h2>
          <p>
            نحترم خصوصيتك في متجر ريحانة للصحة والجمال. عند تصفحك للمتجر أو تقديم طلب شراء،
            قد نجمع المعلومات الأساسية اللازمة لإتمام طلبك وتوصيله مثل الاسم، رقم الهاتف،
            وعنوان التوصيل.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-2">2. كيف نستخدم المعلومات</h2>
          <p>
            تُستخدم المعلومات حصراً لمعالجة الطلبات، تأكيد التوصيل، تحسين تجربة التسوق،
            والرد على استفسارات العملاء عبر قنوات التواصل الرسمية للمتجر.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-2">3. مشاركة البيانات وحمايتها</h2>
          <p>
            لا نقوم ببيع أو تأجير بياناتك الشخصية لأي طرف ثالث. تتم مشاركة بيانات التوصيل فقط
            مع شركات الشحن المعتمدة لإيصال طلبك بأمان.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-2">4. التكامل مع منصات التواصل (فيسبوك)</h2>
          <p>
            يستخدم المتجر واجهة برمجة تطبيقات Meta لنشر المنتجات والعروض الجديدة على صفحتنا
            الرسمية &quot;ريحانة للصحة والجمال&quot;، دون جمع أي بيانات خاصة بحسابات الزوار.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-2">5. التواصل معنا</h2>
          <p>
            لأي استفسار بخصوص سياسة الخصوصية أو بياناتك، يمكنك التواصل معنا عبر البريد
            الإلكتروني:{" "}
            <a href="mailto:jiyospace1@gmail.com" className="text-blue-600 underline">
              jiyospace1@gmail.com
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}