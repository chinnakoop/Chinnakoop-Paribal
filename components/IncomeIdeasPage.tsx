'use client'
import { useRouter } from 'next/navigation'

type Idea = {
  icon: string
  title: string
  description: string
  income: string
  difficulty: 'ง่าย' | 'ปานกลาง' | 'ยาก'
  tags: string[]
}

const ideas: Idea[] = [
  {
    icon: '💻',
    title: 'งานฟรีแลนซ์ออนไลน์',
    description: 'รับงานออกแบบกราฟิก เขียนบทความ แปลภาษา หรือพัฒนาเว็บไซต์ผ่านแพลตฟอร์มฟรีแลนซ์ ทำได้จากที่บ้านในเวลาว่าง',
    income: '3,000 – 50,000 บาท/เดือน',
    difficulty: 'ปานกลาง',
    tags: ['Upwork', 'Fiverr', 'Fastwork'],
  },
  {
    icon: '🛒',
    title: 'ขายของออนไลน์',
    description: 'เปิดร้านขายสินค้าผ่าน Shopee, Lazada, TikTok Shop หรือ Facebook Marketplace ไม่ต้องมีหน้าร้าน เริ่มต้นด้วยสินค้าที่สนใจ',
    income: '5,000 – 100,000 บาท/เดือน',
    difficulty: 'ง่าย',
    tags: ['Shopee', 'Lazada', 'TikTok Shop'],
  },
  {
    icon: '📱',
    title: 'สร้างคอนเทนต์บนโซเชียลมีเดีย',
    description: 'เปิด YouTube, TikTok, หรือ Instagram แชร์ความรู้ ทักษะ หรือความบันเทิง สร้างรายได้จากโฆษณาและสปอนเซอร์เมื่อมีผู้ติดตามมากพอ',
    income: '1,000 – 500,000 บาท/เดือน',
    difficulty: 'ยาก',
    tags: ['YouTube', 'TikTok', 'Instagram'],
  },
  {
    icon: '🏠',
    title: 'ให้เช่าทรัพย์สิน',
    description: 'ให้เช่าห้อง บ้าน รถยนต์ หรืออุปกรณ์ที่ไม่ได้ใช้งานประจำ ผ่าน Airbnb, Agoda, หรือประกาศในกลุ่มออนไลน์',
    income: '3,000 – 30,000 บาท/เดือน',
    difficulty: 'ง่าย',
    tags: ['Airbnb', 'Agoda', 'Facebook'],
  },
  {
    icon: '📚',
    title: 'สอนออนไลน์หรือติวเตอร์',
    description: 'ถ่ายทอดความรู้ที่มีผ่านคอร์สออนไลน์หรือสอนพิเศษ ไม่ว่าจะเป็นภาษา คณิตศาสตร์ ดนตรี หรือทักษะอาชีพ',
    income: '5,000 – 40,000 บาท/เดือน',
    difficulty: 'ปานกลาง',
    tags: ['Skillane', 'Udemy', 'Line OA'],
  },
  {
    icon: '🍳',
    title: 'รับทำอาหาร/เบเกอรี่ขาย',
    description: 'ทำอาหาร ขนม หรือเบเกอรี่ขายออนไลน์ รับออเดอร์ผ่านโซเชียลมีเดีย หรือฝากขายในร้านสะดวกซื้อใกล้บ้าน',
    income: '3,000 – 30,000 บาท/เดือน',
    difficulty: 'ง่าย',
    tags: ['Facebook', 'Line', 'Grab'],
  },
  {
    icon: '📈',
    title: 'ลงทุนในตลาดหุ้น/กองทุน',
    description: 'ลงทุนระยะยาวในหุ้น กองทุนรวม หรือ ETF เริ่มต้นด้วยเงินน้อยได้ ควรศึกษาก่อนลงทุนและกระจายความเสี่ยง',
    income: 'แปรผันตามการลงทุน',
    difficulty: 'ยาก',
    tags: ['SET', 'กองทุนรวม', 'ETF'],
  },
  {
    icon: '🚗',
    title: 'รับส่งผู้โดยสาร/ส่งอาหาร',
    description: 'ใช้เวลาว่างขับรถรับส่งผู้โดยสารหรือส่งอาหารผ่านแอปพลิเคชัน ควบคุมเวลาทำงานได้เอง',
    income: '3,000 – 20,000 บาท/เดือน',
    difficulty: 'ง่าย',
    tags: ['Grab', 'LINE MAN', 'Bolt'],
  },
  {
    icon: '✍️',
    title: 'เขียนบทความ/บล็อก',
    description: 'เขียนบทความให้เว็บไซต์หรือเปิดบล็อกส่วนตัว สร้างรายได้จากโฆษณา Google AdSense หรือรับจ้างเขียน',
    income: '2,000 – 20,000 บาท/เดือน',
    difficulty: 'ปานกลาง',
    tags: ['บล็อก', 'AdSense', 'ฟรีแลนซ์'],
  },
  {
    icon: '🎨',
    title: 'ขายงานศิลปะ/งานฝีมือ',
    description: 'นำงานศิลปะ ภาพวาด งานถักทอ หรือสินค้า handmade ขายออนไลน์ผ่าน Etsy, Shopee หรือตลาดนัดออนไลน์',
    income: '2,000 – 30,000 บาท/เดือน',
    difficulty: 'ปานกลาง',
    tags: ['Etsy', 'Shopee', 'Facebook'],
  },
  {
    icon: '🤝',
    title: 'งานพาร์ทไทม์/งานกิ๊ก',
    description: 'หางานพาร์ทไทม์ตามช่วงเวลาที่ว่าง เช่น พนักงานร้านอาหาร งานอีเวนต์ งานคลังสินค้า หรือล่ามแปลภาษา',
    income: '3,000 – 15,000 บาท/เดือน',
    difficulty: 'ง่าย',
    tags: ['JobsDB', 'Indeed', 'Facebook'],
  },
  {
    icon: '🤖',
    title: 'บริการ AI/เทคโนโลยี',
    description: 'ช่วยธุรกิจหรือบุคคลในการใช้งาน AI เช่น สร้างภาพ เขียนคอนเทนต์ หรือพัฒนา chatbot ทักษะ AI กำลังเป็นที่ต้องการสูง',
    income: '5,000 – 80,000 บาท/เดือน',
    difficulty: 'ปานกลาง',
    tags: ['ChatGPT', 'Midjourney', 'Automation'],
  },
]

const difficultyColor: Record<Idea['difficulty'], string> = {
  ง่าย: 'bg-green-100 text-green-700',
  ปานกลาง: 'bg-yellow-100 text-yellow-700',
  ยาก: 'bg-red-100 text-red-700',
}

export default function IncomeIdeasPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">
          <button onClick={() => router.push('/admin')} className="text-gray-500 hover:text-gray-700 text-sm flex items-center gap-1">
            ← กลับ
          </button>
          <h1 className="text-lg font-bold text-gray-800">💡 ไอเดียหารายได้เพิ่ม</h1>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <p className="text-gray-500 text-sm">รวม {ideas.length} ไอเดียสร้างรายได้เสริม เลือกให้เหมาะกับทักษะและเวลาของคุณ</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ideas.map((idea) => (
            <div key={idea.title} className="bg-white rounded-xl shadow-sm p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{idea.icon}</span>
                  <h3 className="font-semibold text-gray-800 leading-snug">{idea.title}</h3>
                </div>
                <span className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${difficultyColor[idea.difficulty]}`}>
                  {idea.difficulty}
                </span>
              </div>

              <p className="text-sm text-gray-600 leading-relaxed">{idea.description}</p>

              <div className="mt-auto pt-2 border-t border-gray-100 flex items-center justify-between">
                <div>
                  <span className="text-xs text-gray-400">รายได้โดยประมาณ</span>
                  <div className="text-sm font-semibold text-blue-700">{idea.income}</div>
                </div>
                <div className="flex flex-wrap gap-1 justify-end">
                  {idea.tags.map(tag => (
                    <span key={tag} className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{tag}</span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 bg-blue-50 border border-blue-100 rounded-xl p-5 text-sm text-blue-800">
          <strong>💡 เคล็ดลับ:</strong> เริ่มจากสิ่งที่คุณถนัดหรือสนใจอยู่แล้ว ทดลองทำควบคู่กับงานหลักก่อน
          แล้วค่อยขยายเมื่อมีรายได้และประสบการณ์มากขึ้น อย่าลืมบันทึกรายรับ-รายจ่ายและเสียภาษีให้ถูกต้อง
        </div>
      </div>
    </div>
  )
}
