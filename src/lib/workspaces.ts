import mjuKnowledgeJson from "@/data/mju_knowledge.json";
import mjuLocationsJson from "@/data/mju_locations.json";
import cmKnowledgeJson from "@/data/chiangmai_knowledge.json";
import cmLocationsJson from "@/data/chiangmai_locations.json";
import thKnowledgeJson from "@/data/thailand_public_knowledge.json";
import thLocationsJson from "@/data/thailand_public_locations.json";
import type {
  ActivityRecord,
  AppLanguage,
  KnowledgeEntry,
  KnowledgeStatus,
  LocationsData,
  StudentTask,
  UserRole,
  WorkspaceId,
} from "@/types";

export const DEFAULT_WORKSPACE_ID: WorkspaceId = "thailand_public";

export type WorkspaceIconKey = "globe" | "mountain" | "graduation-cap";

export interface WorkspaceConfig {
  id: WorkspaceId;
  icon: WorkspaceIconKey;
  name: Record<AppLanguage, string>;
  shortName: Record<AppLanguage, string>;
  subtitle: Record<AppLanguage, string>;
  heroTitle: Record<AppLanguage, string>;
  heroSubtitle: Record<AppLanguage, string>;
  inputPlaceholder: Record<AppLanguage, string>;
  mapCenter: [number, number];
  mapZoom: number;
  hasShuttleSimulation: boolean;
  defaultSourceUrl: string;
  fallbackContact: Record<AppLanguage, string>;
  scopeLabels: Record<
    AppLanguage,
    { all: string; campus: string; external: string }
  >;
  roleLabels: Record<
    AppLanguage,
    Record<
      UserRole,
      {
        shortLabel: string;
        badge: string;
        greeting: string;
        quickActions: string[];
      }
    >
  >;
  starterTasks: StudentTask[];
  starterActivities: ActivityRecord[];
}

export const WORKSPACE_CONFIGS: Record<WorkspaceId, WorkspaceConfig> = {
  thailand_public: {
    id: "thailand_public",
    icon: "globe",
    name: {
      th: "ทั่วไทย & ชีวิตประจำวัน",
      en: "Thailand Public & Everyday Life",
      zh: "全泰国公共与日常生活",
    },
    shortName: {
      th: "ทั่วไทย",
      en: "Thailand",
      zh: "全泰国",
    },
    subtitle: {
      th: "พาสปอร์ต • ใบขับขี่ • สิทธิรักษา • รถไฟฟ้า • แปลป้ายไทย",
      en: "Passport • ID/License • Transit • Visa • Thai Sign Scanner",
      zh: "护照签证 • 轨道交通 • 医疗急救 • 泰文告示智能扫描",
    },
    heroTitle: {
      th: "มีเรื่องไหนให้ช่วยหาคำตอบ หรือช่วยอ่านเอกสารไหมครับ?",
      en: "What can I help you find or translate in Thailand today?",
      zh: "今天想查询泰国哪项信息，或翻译哪张泰文告示？",
    },
    heroSubtitle: {
      th: "ถามขั้นตอนพาสปอร์ต ใบขับขี่ รถไฟฟ้า ที่เที่ยว หรือส่งรูปป้ายให้ช่วยสรุปเป็นขั้นตอนง่ายๆ",
      en: "Ask about Thai civic services, transit, visa rules, or snap any Thai sign into an English checklist.",
      zh: "可咨询泰国交通、签证、景点开放时间，或拍下泰文告示与菜单一键转为中文步骤。",
    },
    inputPlaceholder: {
      th: "พิมพ์ถาม เช่น ทำพาสปอร์ตใช้อะไร, ต่อใบขับขี่, วัดพระแก้วเปิดกี่โมง...",
      en: "Ask e.g. Grand Palace hours, Airport Rail Link, 90-day visa report...",
      zh: "输入问题，例如：大皇宫几点开放、机场快线怎么坐、90天报到...",
    },
    mapCenter: [13.7649, 100.5383],
    mapZoom: 12,
    hasShuttleSimulation: false,
    defaultSourceUrl: "https://www.gcc.go.th",
    fallbackContact: {
      th: "ขออภัยครับ ยังไม่พบข้อมูลที่ยืนยันแล้วในหมวดนี้ แนะนำติดต่อศูนย์บริการข้อมูลภาครัฐ โทร 1111 หรือสายด่วนท่องเที่ยว ททท. โทร 1672",
      en: "Sorry, I couldn't find verified information on this topic yet. For official assistance in Thailand, call Government Contact Center 1111 or TAT Tourist Hotline 1672 (Tourist Police 1155).",
      zh: "抱歉，当前知识库暂未收录该核实信息。如需泰国官方协助，请拨打政府服务中心 1111、旅游局热线 1672 或旅游警察 1155。",
    },
    scopeLabels: {
      th: {
        all: "ทุกหมวด",
        campus: "บริการรัฐ & ขนส่ง",
        external: "ท่องเที่ยว & ไลฟ์สไตล์",
      },
      en: {
        all: "All Areas",
        campus: "Civic & Transit",
        external: "Travel & Dining",
      },
      zh: {
        all: "全部类别",
        campus: "政务与交通",
        external: "旅游与美食",
      },
    },
    roleLabels: {
      th: {
        student: {
          shortLabel: "คนทั่วไป",
          badge: "ผู้ช่วยธุระ & ชีวิตประจำวัน",
          greeting:
            "สวัสดีครับ! ถามขั้นตอนทำพาสปอร์ต ต่อใบขับขี่ ประกันสังคม ยื่นภาษี หรือกดถ่ายรูปเอกสาร/บิล/ป้ายไทยเพื่อสร้าง Checklist ลงปฏิทินได้เลย",
          quickActions: [
            "ทำพาสปอร์ตต้องเตรียมอะไรและจองคิวที่ไหน?",
            "ต่อใบขับขี่ออนไลน์ต้องทำยังไงบ้าง?",
            "สิทธิทำฟันประกันสังคม 900 บาทใช้ยังไง?",
            "รวมเบอร์สายด่วนฉุกเฉินและอายัดบัญชีม้า 1441",
          ],
        },
        staff: {
          shortLabel: "ผู้ดูแล/ร้านค้า",
          badge: "จัดการข้อมูลสถานที่ & ร้านค้า",
          greeting:
            "โหมดผู้ดูแลพื้นที่และร้านค้า: วางข้อความประกาศเพื่อใช้ AI ถอดข้อมูลเข้าคลัง ปรับเวลาเปิด-ปิด หรือปักหมุดร้านค้าใหม่บนแผนที่ได้ทันที",
          quickActions: [
            "เวลาทำการกรมการกงสุล แจ้งวัฒนะ เปิดกี่โมง?",
            "วิธียื่นภาษีออนไลน์ D-MyTax กรมสรรพากร",
            "การเดินทางรถไฟฟ้า BTS/MRT และแตะบัตร EMV",
          ],
        },
        visitor: {
          shortLabel: "นักท่องเที่ยว",
          badge: "เที่ยวไทย 3 ภาษา (TH/EN/ZH)",
          greeting:
            "ยินดีต้อนรับสู่ประเทศไทย! เช็กเวลาเปิด-ปิดวัดพระแก้ว จตุจักร เยาวราช การเดินทาง Airport Rail Link หรือสแกนป้าย/เมนูภาษาไทยเป็น 3 ภาษาได้ทันที",
          quickActions: [
            "วัดพระแก้วเปิดกี่โมงและต้องแต่งกายยังไง?",
            "จากสนามบินสุวรรณภูมิเข้าเมืองด้วย Airport Rail Link ยังไง?",
            "สตรีทฟู้ดเยาวราชและตลาดนัดจตุจักรเปิดวันไหน?",
            "ชาวต่างชาติรายงานตัว 90 วันและต่อวีซ่าที่ไหน?",
          ],
        },
      },
      en: {
        student: {
          shortLabel: "Resident",
          badge: "Everyday Civic & Life Hub",
          greeting:
            "Hi! Ask about Thai passports, driver's licenses, transit, healthcare, or snap any Thai letter/bill/sign to turn it into an English checklist & calendar event.",
          quickActions: [
            "How do I renew a driver's license at DLT Chatuchak?",
            "How do BTS, MRT EMV tap-to-pay, and Airport Rail Link work?",
            "What are Thailand's emergency and cyber-scam hotlines?",
            "Where do I file personal income tax online in Thailand?",
          ],
        },
        staff: {
          shortLabel: "Organizer",
          badge: "Venue & Community Ops",
          greeting:
            "Area & Merchant Operations Mode: ingest announcements with AI, update live venue hours, or pin a new shop/service onto the live map.",
          quickActions: [
            "When does Consular Affairs Chaeng Watthana open?",
            "Immigration Division 1 Chaeng Watthana opening hours",
            "Suvarnabhumi Airport Rail Link operating hours",
          ],
        },
        visitor: {
          shortLabel: "Traveler",
          badge: "Thailand Guide (TH/EN/ZH)",
          greeting:
            "Welcome to Thailand! Check live UTC+7 opening status for the Grand Palace, Chatuchak & Yaowarat, ask about 90-day visa rules, or snap any Thai sign/menu.",
          quickActions: [
            "What are the Grand Palace opening hours and dress code?",
            "How do I get from Suvarnabhumi Airport to downtown Bangkok?",
            "When are Chatuchak Market and Yaowarat Chinatown open?",
            "Where do foreigners extend a tourist visa or do 90-day report?",
          ],
        },
      },
      zh: {
        student: {
          shortLabel: "常住居民",
          badge: "日常政务与生活助手",
          greeting:
            "您好！可查询泰国交通、签证90天报到、证件办理与急救电话，或拍下任何泰文账单/通知/告示，一键生成中文待办清单与日历提醒。",
          quickActions: [
            "曼谷轻轨BTS、地铁MRT刷Visa卡和机场快线怎么坐？",
            "在泰国遇到紧急情况或电信诈骗该打什么电话？",
            "外国人在曼谷如何办理90天报到与签证延期？",
          ],
        },
        staff: {
          shortLabel: "商户/管理",
          badge: "场所与商户运营台",
          greeting:
            "场所与商户管理模式：支持 AI 提取泰文公告、实时调整营业时间，或在地图上新增门店坐标。",
          quickActions: [
            "曼谷政府综合大楼B座移民局几点开门？",
            "泰国领事司认证中心办公时间是几点？",
          ],
        },
        visitor: {
          shortLabel: "游客指南",
          badge: "畅游泰国三语助手",
          greeting:
            "欢迎来到泰国！实时查看大皇宫、恰图恰市场、唐人街营业状态，查询机场快线交通，或拍照翻译泰文菜单与路牌。",
          quickActions: [
            "曼谷大皇宫和玉佛寺几点开放？有什么着装要求？",
            "从素万那普机场怎么坐机场快线去市区？",
            "恰图恰周末市场和唐人街耀华力路夜市几点营业？",
            "在泰国旅游遇到问题打哪个中文旅游警察热线？",
          ],
        },
      },
    },
    starterTasks: [
      {
        id: "task-th-seed-1",
        title: "ต่ออายุใบขับขี่รถยนต์ 5 ปี (จองคิว DLT Smart Queue)",
        whereToSubmit: "กรมการขนส่งทางบก จตุจักร อาคาร 4",
        deadlineText: "ภายใน 28 ธ.ค. 2569 เวลา 15:30 น.",
        deadlineIso: "2026-12-28",
        checklist: [
          "อบรมออนไลน์ 1 ชม. ที่ www.dlt-elearning.com และแคปผลผ่านการอบรม",
          "ขอใบรับรองแพทย์ (อายุไม่เกิน 1 เดือน)",
          "เตรียมบัตรประชาชนตัวจริง + ใบขับขี่เดิมไปตามคิวจอง",
        ],
        completed: false,
        createdAt: "2026-12-08T09:00:00+07:00",
      },
    ],
    starterActivities: [
      {
        id: "act-th-seed-1",
        title: "อบรมต่อใบขับขี่ออนไลน์ DLT e-Learning",
        category: "ด้านวิชาการและทักษะอาชีพ",
        hours: 1,
        date: "2026-12-08",
        createdAt: "2026-12-08T10:00:00+07:00",
      },
      {
        id: "act-th-seed-2",
        title: "กิจกรรมอาสาพัฒนาพื้นที่สีเขียวสวนจตุจักร",
        category: "ด้านพัฒนาบุคลิกภาพ",
        hours: 3,
        date: "2026-12-10",
        createdAt: "2026-12-10T09:00:00+07:00",
      },
    ],
  },

  chiangmai_city: {
    id: "chiangmai_city",
    icon: "mountain",
    name: {
      th: "เชียงใหม่ Smart City & ท่องเที่ยว",
      en: "Chiang Mai Smart City & Tourism",
      zh: "清迈智慧城市与旅游指南",
    },
    shortName: {
      th: "เชียงใหม่",
      en: "Chiang Mai",
      zh: "清迈",
    },
    subtitle: {
      th: "ดอยสุเทพ • ท่าแพ • นิมมาน • รถแดง • สนามบิน CNX",
      en: "Doi Suthep • Old City • Nimman • CNX Transit • Visa",
      zh: "素贴山 • 塔佩门 • 宁曼路 • 双条车 • 清迈移民局",
    },
    heroTitle: {
      th: "วันนี้ไปไหน หรือหาข้อมูลอะไรในเชียงใหม่ดีครับ?",
      en: "Where are you heading in Chiang Mai today?",
      zh: "今天想去清迈哪里，或需要查询什么信息？",
    },
    heroSubtitle: {
      th: "เช็กเวลาเปิด-ปิดดอยสุเทพ ถนนคนเดินท่าแพ สนามบิน รพ.สวนดอก หรือถ่ายรูปเมนู/ป้ายให้ช่วยแปล",
      en: "Check live hours for Doi Suthep, Tha Phae, Nimman, CNX Airport, or snap any Thai sign.",
      zh: "查询素贴山、塔佩门、宁曼路、清迈机场与移民局时间，或拍照翻译泰文告示。",
    },
    inputPlaceholder: {
      th: "พิมพ์ถาม เช่น ดอยสุเทพเปิดกี่โมง, ถนนคนเดินท่าแพ, ตม.เชียงใหม่...",
      en: "Ask e.g. Doi Suthep hours, Sunday Walking Street, Chiang Mai Immigration...",
      zh: "输入问题，例如：双龙寺几点开放、塔佩门周日夜市、清迈移民局...",
    },
    mapCenter: [18.7883, 98.9853],
    mapZoom: 13,
    hasShuttleSimulation: false,
    defaultSourceUrl: "https://www.tourismthailand.org",
    fallbackContact: {
      th: "ขออภัยครับ ยังไม่พบข้อมูลนี้ในคลังข้อมูลเชียงใหม่ แนะนำติดต่อ ททท. สำนักงานเชียงใหม่ โทร 1672 หรือตำรวจท่องเที่ยว โทร 1155",
      en: "Sorry, I couldn't find verified Chiang Mai info on this topic yet. Please contact TAT Tourist Hotline at 1672 or Chiang Mai Tourist Police at 1155.",
      zh: "抱歉，清迈知识库暂未收录该核实信息。请致电泰国旅游局热线 1672 或清迈旅游警察 1155。",
    },
    scopeLabels: {
      th: {
        all: "ทั่วเชียงใหม่",
        campus: "บริการเมือง & เดินทาง",
        external: "ที่เที่ยว & ตลาด",
      },
      en: {
        all: "All Chiang Mai",
        campus: "City & Transit",
        external: "Sights & Markets",
      },
      zh: {
        all: "清迈全域",
        campus: "城市与交通",
        external: "景点与夜市",
      },
    },
    roleLabels: {
      th: {
        student: {
          shortLabel: "คนพื้นที่",
          badge: "ผู้ช่วยคนเชียงใหม่ & Nomad",
          greeting:
            "สวัสดีเจ้า/ครับ! เช็กเวลาเปิด-ปิดสถานที่ราชการ รพ.สวนดอก สนามบินเชียงใหม่ คาเฟ่นิมมาน หรือถ่ายป้ายประกาศแปลงเป็น Checklist ได้เลย",
          quickActions: [
            "ทำพาสปอร์ตหรือติดต่อฉุกเฉินในเชียงใหม่ได้ที่ไหน?",
            "ย่านนิมมานและ One Nimman เปิดกี่โมง?",
            "ซื้อของฝากกาดหลวง (ตลาดวโรรส) เปิดถึงกี่โมง?",
          ],
        },
        staff: {
          shortLabel: "ร้านค้า/เมือง",
          badge: "จัดการข้อมูลร้านค้าเชียงใหม่",
          greeting:
            "โหมดผู้ประกอบการและผู้ดูแลพื้นที่เชียงใหม่: อัปเดตเวลาเปิด-ปิดร้าน ปักหมุดร้านใหม่ หรือให้ AI ถอดประกาศกิจกรรมเข้าสู่ระบบ",
          quickActions: [
            "สนามบินเชียงใหม่ไปในคูเมืองเดินทางยังไง?",
            "ตม. เชียงใหม่ เปิดทำการวันและเวลาไหน?",
          ],
        },
        visitor: {
          shortLabel: "นักท่องเที่ยว",
          badge: "เที่ยวเชียงใหม่ 3 ภาษา",
          greeting:
            "ยินดีต้อนรับสู่เชียงใหม่! เช็กเวลาเปิด-ปิดดอยสุเทพ ถนนคนเดินท่าแพ ม่อนแจ่ม หรือสแกนป้าย/เมนูอาหารเหนือเป็นไทย-อังกฤษ-จีนได้ทันที",
          quickActions: [
            "ขึ้นวัดพระธาตุดอยสุเทพเปิดกี่โมงและขึ้นรถแดงที่ไหน?",
            "ถนนคนเดินท่าแพวันอาทิตย์และวัวลายวันเสาร์เปิดกี่โมง?",
            "ไปเที่ยวม่อนแจ่มและสวนพฤกษศาสตร์แม่ริมยังไง?",
            "ต่อวีซ่าที่ ตม. เชียงใหม่ อยู่ตรงไหน?",
          ],
        },
      },
      en: {
        student: {
          shortLabel: "Local/Nomad",
          badge: "Chiang Mai Resident & Nomad",
          greeting:
            "Hello from Chiang Mai! Check coworking areas in Nimman, Chiang Mai Immigration hours, airport transport, or snap any Thai sign into English.",
          quickActions: [
            "Where is Chiang Mai Immigration for visa extension and 90-day report?",
            "What are One Nimman's opening hours?",
            "Emergency hospital and tourist police contacts in Chiang Mai",
          ],
        },
        staff: {
          shortLabel: "Merchant/Ops",
          badge: "Chiang Mai Shop & Venue Ops",
          greeting:
            "Chiang Mai Venue & Merchant Console: ingest event posters via AI, adjust live store hours, or add a new venue pin to the map.",
          quickActions: [
            "How to get from Chiang Mai Airport (CNX) to Old City?",
            "When does Warorot Market (Kad Luang) open and close?",
          ],
        },
        visitor: {
          shortLabel: "Traveler",
          badge: "Chiang Mai Guide (TH/EN/ZH)",
          greeting:
            "Welcome to Chiang Mai! Check live open hours for Doi Suthep, Tha Phae Walking Street, Mon Jam, or translate Northern Thai menus instantly.",
          quickActions: [
            "When does Wat Phra That Doi Suthep open and how do red songthaews work?",
            "When are Sunday Tha Phae and Saturday Wua Lai walking streets open?",
            "How do I visit Mon Jam and Queen Sirikit Botanic Garden?",
          ],
        },
      },
      zh: {
        student: {
          shortLabel: "常住/游民",
          badge: "清迈生活与数字游民助手",
          greeting:
            "您好！可查询清迈移民局签证延期、宁曼路办公咖啡馆、松德医院急诊信息，或拍照识别任何泰文通知。",
          quickActions: [
            "清迈移民局在哪里？几点办公？",
            "宁曼一号 (One Nimman) 营业时间是几点？",
            "清迈急诊医院和中文旅游警察电话是多少？",
          ],
        },
        staff: {
          shortLabel: "商户管理",
          badge: "清迈商户与景点运营台",
          greeting:
            "清迈商户与场地运营后台：使用 AI 提取活动海报、实时修改门店营业时间，或在地图上新增店铺位置。",
          quickActions: [
            "从清迈国际机场怎么去古城？车费多少？",
            "瓦洛洛市场（嘎龙市场）几点关门？",
          ],
        },
        visitor: {
          shortLabel: "清迈游客",
          badge: "清迈三语导览助手",
          greeting:
            "欢迎来到清迈！实时查询素贴山双龙寺、塔佩门周日夜市、蒙占山开放状态，或拍照翻译泰北特色菜单。",
          quickActions: [
            "素贴山双龙寺几点开放？在哪里坐红色双条车上山？",
            "塔佩门周日夜市和周六银街夜市几点开始？",
            "去湄林蒙占山看云海和皇后植物园怎么安排？",
          ],
        },
      },
    },
    starterTasks: [
      {
        id: "task-cm-seed-1",
        title: "ต่อวีซ่า / รายงานตัว 90 วันที่ ตม. เชียงใหม่",
        whereToSubmit: "ตรวจคนเข้าเมืองจังหวัดเชียงใหม่ (ถ.สนามบิน)",
        deadlineText: "วันศุกร์ ก่อนเวลา 16:30 น.",
        deadlineIso: "2026-12-24",
        checklist: [
          "เตรียมพาสปอร์ตตัวจริง + สำเนาหน้าแรกและหน้าวีซ่าล่าสุด",
          "เตรียมใบแจ้งที่พัก TM.30 และรูปถ่าย 4x6 ซม.",
          "ยื่นก่อนพักเที่ยง 12:00 น. หรือช่วงบ่าย 13:00-16:30 น.",
        ],
        completed: false,
        createdAt: "2026-12-08T09:00:00+07:00",
      },
    ],
    starterActivities: [
      {
        id: "act-cm-seed-1",
        title: "Chiang Mai Digital Nomad & AI Meetup @ Nimman",
        category: "ด้านวิชาการและทักษะอาชีพ",
        hours: 3,
        date: "2026-12-09",
        createdAt: "2026-12-09T14:00:00+07:00",
      },
    ],
  },

  mju_campus: {
    id: "mju_campus",
    icon: "graduation-cap",
    name: {
      th: "ม.แม่โจ้ (Campus Pilot)",
      en: "Maejo University (Campus Pilot)",
      zh: "梅州大学校园示范区 (MJU)",
    },
    shortName: {
      th: "ม.แม่โจ้",
      en: "MJU Campus",
      zh: "梅州大学",
    },
    subtitle: {
      th: "ทะเบียน มจ.16 • รถรางสด • หอสมุด • ร้านรอบมอ",
      en: "Registrar • Live Campus Tram • Library • Campus Shops",
      zh: "教务选退课 • 校园电车 • 图书馆 • 周边美食",
    },
    heroTitle: {
      th: "ค้นหาข้อมูลเรียน รถราง และสถานที่ใน ม.แม่โจ้",
      en: "Ask anything about Maejo University campus & nearby spots",
      zh: "查询梅州大学校内事务、电车路线与周边美食",
    },
    heroSubtitle: {
      th: "ถามเรื่องลงทะเบียน มจ.16 กยศ. หอสมุด รถราง หรือถ่ายรูปใบประกาศเพื่อเก็บลงปฏิทิน",
      en: "Ask about MJU.16 registration, Smart Library hours, free campus shuttle, or snap Thai notices.",
      zh: "咨询选退课、图书馆与校园电车，或拍下泰文校园通知一键加入日历。",
    },
    inputPlaceholder: {
      th: "พิมพ์ถาม เช่น ยื่นคำร้อง มจ.16, หอสมุดเปิดกี่โมง, กาดหน้ามอ...",
      en: "Ask e.g. MJU.16 add/drop, Smart Library hours, campus shuttle...",
      zh: "输入问题，例如：选课退课、图书馆开放时间、校园电车...",
    },
    mapCenter: [18.8968, 99.0125],
    mapZoom: 15,
    hasShuttleSimulation: true,
    defaultSourceUrl: "https://www.mju.ac.th",
    fallbackContact: {
      th: "ขออภัยครับ ยังไม่พบข้อมูลนี้ในระบบ แนะนำให้ติดต่อสอบถามที่สำนักบริหารและพัฒนาวิชาการ ม.แม่โจ้ โทร 053-873000",
      en: "Sorry, I couldn't find verified information on this topic in the current dataset yet. For campus inquiries, please contact the MJU Call Center at 053-873000.",
      zh: "抱歉，当前知识库中暂未收录该问题的核实信息。如需进一步协助，请联系梅州大学咨询中心：053-873000。",
    },
    scopeLabels: {
      th: {
        all: "ทั้งหมด",
        campus: "ใน ม.แม่โจ้",
        external: "รอบมอ & เที่ยว",
      },
      en: {
        all: "All Zones",
        campus: "On Campus",
        external: "Around & Travel",
      },
      zh: {
        all: "全部区域",
        campus: "校内服务",
        external: "周边与旅游",
      },
    },
    roleLabels: {
      th: {
        student: {
          shortLabel: "นักศึกษา",
          badge: "ผู้ช่วยนักศึกษา ม.แม่โจ้",
          greeting:
            "สวัสดีครับ! ถามเรื่องลงทะเบียน เพิ่ม-ถอน มจ.16 กยศ. ชั่วโมงกิจกรรม หอสมุด รถราง หรือร้านรอบมอได้เลย",
          quickActions: [
            "ขอใบเกรดต้องติดต่อที่ไหน?",
            "ทำบัตรนักศึกษาหายต้องทำยังไง?",
            "จอดรถมอเตอร์ไซค์ตรงไหนได้บ้าง?",
            "กาดหน้ามอเปิดกี่โมง มีอะไรกินบ้าง?",
          ],
        },
        staff: {
          shortLabel: "บุคลากร",
          badge: "ผู้ช่วยบุคลากร & อาจารย์",
          greeting:
            "สวัสดีครับ! จัดการประกาศผ่าน AI อัปเดตเวลาเปิด-ปิดอาคาร หรือถามระบบ ERP / งานคลังได้เลย",
          quickActions: [
            "เข้าระบบ MJU ERP และเบิกจ่ายกองคลังได้ที่ไหน?",
            "จองห้องประชุมศูนย์ประชุมนานาชาติติดต่อเบอร์ไหน?",
            "ขั้นตอนแจ้งซ่อมอินเทอร์เน็ตและบัญชี MJU Account",
          ],
        },
        visitor: {
          shortLabel: "ผู้มาเยือน",
          badge: "ผู้มาติดต่อ & ท่องเที่ยว (3 ภาษา)",
          greeting:
            "ยินดีต้อนรับสู่มหาวิทยาลัยแม่โจ้และเชียงใหม่! ถามจุดจอดรถ ร้านอาหารรอบมอ หรือที่เที่ยวเชียงใหม่ได้ทั้ง ไทย / EN / 中文",
          quickActions: [
            "มาติดต่อราชการ จุดจอดรถผู้มาติดต่อและรถรางขึ้นที่ไหน?",
            "แนะนำที่เที่ยวเชียงใหม่ วัดพระธาตุดอยสุเทพ และม่อนแจ่ม",
            "ถนนคนเดินท่าแพและไนท์บาซาร์เปิดวันและเวลาไหน?",
          ],
        },
      },
      en: {
        student: {
          shortLabel: "Student",
          badge: "MJU Student Assistant",
          greeting:
            "Hi! Ask about course registration (MJU.16), transcripts, Smart Library hours, campus shuttle, or cafés near campus.",
          quickActions: [
            "Where can I request an official transcript?",
            "What are the Smart Library opening hours?",
            "How does the free campus electric tram run?",
            "Recommend local food markets and cafés near MJU",
          ],
        },
        staff: {
          shortLabel: "Staff Ops",
          badge: "Staff & Area Operations",
          greeting:
            "Hello! Ingest announcements with AI, update live building hours, or check MJU ERP & IT support.",
          quickActions: [
            "How do I access MJU ERP and Finance reimbursement?",
            "How to book rooms at the International Convention Center?",
            "Where do I reset MJU Account or campus Wi-Fi?",
          ],
        },
        visitor: {
          shortLabel: "Visitor",
          badge: "Visitor & Chiang Mai Guide",
          greeting:
            "Welcome to Maejo University & Chiang Mai! Check real-time open status, parking, local food, or snap any Thai sign to translate.",
          quickActions: [
            "Where is visitor parking and how do I ride the campus shuttle?",
            "How to visit Doi Suthep Temple and Mon Jam in Chiang Mai?",
            "When are Chiang Mai Sunday Walking Street and Night Bazaar open?",
          ],
        },
      },
      zh: {
        student: {
          shortLabel: "学生模式",
          badge: "梅州大学学生助手",
          greeting:
            "你好！可以随时用中文询问选退课（MJU.16）、成绩单办理、图书馆开放时间、免费校园电车或周边夜市。",
          quickActions: [
            "去哪里申请成绩单？补办学生证怎么办？",
            "学校图书馆几点开门和关门？",
            "免费校园电车怎么乘坐？",
            "学校正门夜市有什么好吃的？几点营业？",
          ],
        },
        staff: {
          shortLabel: "教职运营",
          badge: "教职工与场所运营",
          greeting:
            "您好！支持查询校内 ERP 财务报销、会议中心预订，或前往运营后台用 AI 发布新公告与实时调整营业时间。",
          quickActions: [
            "如何登录 MJU ERP 系统及联系财务处？",
            "国际会议中心如何预约场地？",
          ],
        },
        visitor: {
          shortLabel: "访客导览",
          badge: "访客与清迈导览（三语）",
          greeting:
            "欢迎来到清迈与梅州大学！支持查询实时营业状态、访客停车、素贴山/塔佩门景点攻略，或拍照翻译任何泰文告示与菜单。",
          quickActions: [
            "访客停车场在哪里？如何乘坐校园免费电车？",
            "清迈素贴山双龙寺和蒙占山怎么去？开放时间是几点？",
            "清迈周日塔佩门夜市几点开始？",
          ],
        },
      },
    },
    starterTasks: [
      {
        id: "task-seed-1",
        title: "ยื่นคำร้องขอเพิ่ม-ถอนรายวิชา (มจ.16)",
        whereToSubmit: "เคาน์เตอร์บริการ อาคารอำนวย ยศสุข",
        deadlineText: "ภายใน 20 ธ.ค. 2569 เวลา 16:30 น.",
        deadlineIso: "2026-12-20",
        checklist: [
          "กรอกแบบฟอร์ม มจ.16 ให้ครบถ้วน",
          "ขออาจารย์ที่ปรึกษาลงนามรับรอง",
          "แนบสำเนาบัตรนักศึกษาแล้วยื่นที่อาคารอำนวย ยศสุข",
        ],
        completed: false,
        createdAt: "2026-12-06T08:00:00+07:00",
      },
    ],
    starterActivities: [
      {
        id: "act-seed-1",
        title: "ปฐมนิเทศนักศึกษาใหม่ ม.แม่โจ้",
        category: "ด้านพัฒนาบุคลิกภาพ",
        hours: 6,
        date: "2026-06-15",
        createdAt: "2026-06-15T09:00:00+07:00",
      },
      {
        id: "act-seed-2",
        title: "อบรม AI Literacy & Gemini Workshop",
        category: "ด้านวิชาการและทักษะอาชีพ",
        hours: 4,
        date: "2026-11-20",
        createdAt: "2026-11-20T13:00:00+07:00",
      },
    ],
  },
};

export const WORKSPACE_LIST: WorkspaceConfig[] = [
  WORKSPACE_CONFIGS.thailand_public,
  WORKSPACE_CONFIGS.chiangmai_city,
  WORKSPACE_CONFIGS.mju_campus,
];

export function isValidWorkspaceId(value: unknown): value is WorkspaceId {
  return (
    value === "thailand_public" ||
    value === "chiangmai_city" ||
    value === "mju_campus"
  );
}

export function resolveWorkspaceId(
  value: unknown,
  fallback: WorkspaceId = DEFAULT_WORKSPACE_ID
): WorkspaceId {
  return isValidWorkspaceId(value) ? value : fallback;
}

export function getWorkspaceConfig(
  workspaceId?: WorkspaceId | string | null
): WorkspaceConfig {
  const id = resolveWorkspaceId(workspaceId);
  return WORKSPACE_CONFIGS[id];
}

function normalizeDocs(
  raw: KnowledgeEntry[],
  workspaceId: WorkspaceId
): KnowledgeEntry[] {
  return raw.map((doc) => ({
    ...doc,
    workspaceId: doc.workspaceId ?? workspaceId,
    status: doc.status ?? ("verified" as KnowledgeStatus),
    sourceType: doc.sourceType ?? ("official" as const),
    expiresAt: doc.expiresAt ?? null,
  }));
}

function normalizeLocations(
  raw: LocationsData,
  workspaceId: WorkspaceId
): LocationsData {
  return {
    buildings: raw.buildings.map((b) => ({
      ...b,
      workspaceId: b.workspaceId ?? workspaceId,
    })),
    tramRoute: raw.tramRoute ?? [],
    tramPath: raw.tramPath,
    ...(raw.tramLines ? { tramLines: raw.tramLines } : {}),
  };
}

const INITIAL_DOCS_BY_WORKSPACE: Record<WorkspaceId, KnowledgeEntry[]> = {
  thailand_public: normalizeDocs(
    thKnowledgeJson as KnowledgeEntry[],
    "thailand_public"
  ),
  chiangmai_city: normalizeDocs(
    cmKnowledgeJson as KnowledgeEntry[],
    "chiangmai_city"
  ),
  mju_campus: normalizeDocs(mjuKnowledgeJson as KnowledgeEntry[], "mju_campus"),
};

const INITIAL_LOCATIONS_BY_WORKSPACE: Record<WorkspaceId, LocationsData> = {
  thailand_public: normalizeLocations(
    thLocationsJson as LocationsData,
    "thailand_public"
  ),
  chiangmai_city: normalizeLocations(
    cmLocationsJson as LocationsData,
    "chiangmai_city"
  ),
  mju_campus: normalizeLocations(
    mjuLocationsJson as LocationsData,
    "mju_campus"
  ),
};

export function getWorkspaceInitialDocs(
  workspaceId: WorkspaceId = DEFAULT_WORKSPACE_ID
): KnowledgeEntry[] {
  return INITIAL_DOCS_BY_WORKSPACE[workspaceId].map((doc) => ({
    ...doc,
    roles: [...doc.roles],
    keywords: [...doc.keywords],
  }));
}

export function getWorkspaceInitialLocations(
  workspaceId: WorkspaceId = DEFAULT_WORKSPACE_ID
): LocationsData {
  const data = INITIAL_LOCATIONS_BY_WORKSPACE[workspaceId];
  return {
    buildings: data.buildings.map((b) => ({
      ...b,
      aliases: [...b.aliases],
    })),
    tramRoute: data.tramRoute.map((s) => ({ ...s })),
    ...(data.tramPath
      ? { tramPath: data.tramPath.map((p) => ({ ...p })) }
      : {}),
    ...(data.tramLines
      ? {
          tramLines: data.tramLines.map((line) => ({
            ...line,
            stops: line.stops.map((s) => ({
              ...s,
              ...(s.interchangeWith
                ? { interchangeWith: [...s.interchangeWith] }
                : {}),
            })),
            ...(line.path ? { path: line.path.map((p) => ({ ...p })) } : {}),
            ...(line.scheduleBands
              ? {
                  scheduleBands: line.scheduleBands.map((b) => ({
                    ...b,
                    ...(b.departures ? { departures: [...b.departures] } : {}),
                  })),
                }
              : {}),
          })),
        }
      : {}),
  };
}
