import type { AppLanguage, KnowledgeCategory, ScopeZone, UserRole } from "@/types";

export interface RoleMetadata {
  id: UserRole;
  label: string;
  shortLabel: string;
  badge: string;
  greeting: string;
  quickActions: string[];
}

export interface LocalizedUiCopy {
  shareLabel: string;
  copiedLabel: string;
  scopeOptions: { id: ScopeZone; label: string }[];
  navLabels: {
    chat: string;
    snap: string;
    map: string;
    portal: string;
  };
  chat: {
    currentMode: string;
    welcomeLabel: string;
    suggestedLabel: string;
    listenLabel: string;
    stopListenLabel: string;
    fastCacheLabel: string;
    loadingLabel: string;
    listeningBanner: string;
    inputPlaceholder: string;
    openHoursPrefix: string;
    phonePrefix: string;
    noticePrefix: string;
    viewOnMap: string;
    openGoogleMaps: string;
    speechTag: string;
    connectError: string;
    emptyReplyError: string;
    micPermissionError: string;
    micNoSpeechError: string;
    micUnsupportedError: string;
    startVoiceLabel: string;
    stopVoiceLabel: string;
    sendLabel: string;
    workspace: {
      studentTitle: string;
      studentActivities: string;
      studentDeadlines: string;
      studentNextTask: string;
      calendarBtn: string;
      studentScanBtn: string;
      studentPortalBtn: string;
      staffTitle: string;
      staffDocs: string;
      staffQueue: string;
      staffGaps: string;
      staffIngestBtn: string;
      staffOpsBtn: string;
      visitorTitle: string;
      visitorLiveBoard: string;
      visitorSnapSignBtn: string;
      visitorMapBtn: string;
    };
  };
  snap: {
    title: string;
    subtitlePrefix: string;
    pdpaNotice: string;
    takePhoto: string;
    uploadPhoto: string;
    analyzing: string;
    summaryTitle: string;
    listen: string;
    stop: string;
    whatToDo: string;
    whereToSubmit: string;
    deadline: string;
    checklistTitle: string;
    addCalendar: string;
    savePortal: string;
    savedPortal: string;
    openPortalLink: string;
    openGoogleMaps: string;
    openCampusMap: string;
  };
  map: {
    scopeAriaLabel: string;
    pilotBanner: string;
    liveSimTitle: string;
    tramMarkerTitle: string;
    atStop: string;
    nextStop: string;
    boarding: string;
    etaPrefix: string;
    etaSuffix: string;
    minShort: string;
    noticePrefix: string;
    openGoogleMaps: string;
    viewPin: string;
    categories: { id: string; label: string }[];
  };
  portal: {
    title: string;
    subtitle: string;
    demoBadge: string;
    checkingStorage: string;
    firestoreConnected: string;
    memoryMode: string;
    authDemoOpen: string;
    authTokenProtected: string;
    storageNoteTitle: string;
    storageNoteBody: string;
    staffTitle: string;
    staffDesc: string;
    staffStats: {
      docs: string;
      queue: string;
      gaps: string;
    };
    staffTags: {
      ingest: string;
      queue: string;
      buildings: string;
    };
    studentTitle: string;
    studentDesc: string;
    studentStats: {
      tasks: string;
      activities: string;
      hours: string;
    };
    securityTitle: string;
    securityBody: string;
  };
  staffPortal: {
    backToHub: string;
    switchStudent: string;
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    tokenLabel: string;
    tokenPlaceholder: string;
    authRequiredError: string;
    tabs: {
      ingest: string;
      queue: string;
      analytics: string;
      buildings: string;
    };
    categories: Record<KnowledgeCategory, string>;
    roles: { id: UserRole; label: string }[];
    ingest: {
      heading: string;
      fillSampleBtn: string;
      textareaPlaceholder: string;
      imageMaxSizeError: string;
      imageAttachedPrefix: string;
      uploadImageHint: string;
      emptyInputError: string;
      runBtn: string;
      runningBtn: string;
      elapsedHint: string;
      cancelBtn: string;
      cancelledMsg: string;
      timeoutError: string;
      extractFailError: string;
      connectFailError: string;
      extractSuccess: string;
      draftHeading: string;
      draftTitleLabel: string;
      zoneLabel: string;
      zoneCampus: string;
      zoneExternal: string;
      expiresLabel: string;
      categoryLabel: string;
      rolesLabel: string;
      contentLabel: string;
      keywordsLabel: string;
      publishBtn: string;
      publishFailError: string;
      publishConnectError: string;
      publishSuccessPrefix: string;
      publishSuccessSuffix: string;
    };
    queue: {
      pendingHeading: string;
      emptyPending: string;
      submitterPrefix: string;
      expiresPrefix: string;
      approveBtn: string;
      rejectBtn: string;
      reviewFailError: string;
      approvedMsg: string;
      rejectedMsg: string;
      kbHeading: string;
      searchPlaceholder: string;
      filterAll: string;
      filterVerified: string;
      filterExpired: string;
      statusExpired: string;
      statusVerified: string;
      enableBtn: string;
      expireBtn: string;
      statusFailError: string;
      docDisabledMsg: string;
      docEnabledMsg: string;
    };
    analytics: {
      totalQueries: string;
      answeredRate: string;
      cacheHit: string;
      gapsHeading: string;
      emptyGaps: string;
      rolePrefix: string;
      fillGapBtn: string;
      gapTemplatePrefix: string;
      gapTemplateSuffix: string;
      topHeading: string;
      emptyTop: string;
      countSuffix: string;
    };
    buildings: {
      heading: string;
      noticePrefix: string;
      editBtn: string;
      hoursLabel: string;
      phoneLabel: string;
      tempNoticeLabel: string;
      tempNoticePlaceholder: string;
      saveBtn: string;
      cancelBtn: string;
      saveFailError: string;
      saveSuccessMsg: string;
    };
  };
  studentPortal: {
    backToHub: string;
    switchStaff: string;
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    tabs: {
      tasks: string;
      activities: string;
      submit: string;
    };
    tasks: {
      formHeading: string;
      titlePlaceholder: string;
      wherePlaceholder: string;
      checklistPlaceholder: string;
      addBtn: string;
      emptyTitleError: string;
      addFailError: string;
      addSuccess: string;
      deleteSuccess: string;
      emptyList: string;
      wherePrefix: string;
      deadlinePrefix: string;
      prepPrefix: string;
      addCalendarBtn: string;
      deleteAriaLabel: string;
    };
    activities: {
      progressHeading: string;
      countLabel: string;
      countUnit: string;
      hoursLabel: string;
      hoursUnit: string;
      formHeading: string;
      titlePlaceholder: string;
      hoursPlaceholder: string;
      addBtn: string;
      emptyTitleError: string;
      addFailError: string;
      addSuccess: string;
      hoursBadgeUnit: string;
      categories: { value: string; label: string }[];
    };
    submit: {
      formHeading: string;
      fillSampleBtn: string;
      noticeInfoPrefix: string;
      noticeInfoBold: string;
      noticeInfoSuffix: string;
      titlePlaceholder: string;
      submitterPlaceholder: string;
      contentPlaceholder: string;
      submitBtn: string;
      emptyFieldsError: string;
      submitFailError: string;
      submitSuccess: string;
      defaultSubmitter: string;
      categories: { value: KnowledgeCategory; label: string }[];
      listHeading: string;
      goApproveLink: string;
      byPrefix: string;
      statusApproved: string;
      statusRejected: string;
      statusPending: string;
    };
  };
}

export const ROLE_CONFIGS: Record<UserRole, RoleMetadata> = {
  student: {
    id: "student",
    label: "นักศึกษา",
    shortLabel: "นักศึกษา",
    badge: "โหมดนักศึกษา • Mock-up Pilot",
    greeting:
      "สวัสดีครับ (ข้อมูลภายใน ม.แม่โจ้เป็นชุดจำลอง Pilot พร้อมขยายสู่ร้านค้ารอบมอและการท่องเที่ยว) ถามเรื่องเรียน รถราง หรือที่เที่ยวใกล้เคียงได้เลยครับ",
    quickActions: [
      "ปฏิทินลงทะเบียน และเพิ่ม-ถอน มจ.16 ทำยังไง?",
      "เช็กเกณฑ์ชั่วโมงกิจกรรมจบการศึกษา",
      "ข้อมูลทุนการศึกษาและ กยศ. ติดต่อที่ไหน?",
      "กาดหน้ามอ & คาเฟ่อ่านหนังสือรอบ ม.แม่โจ้มีที่ไหนบ้าง?",
    ],
  },
  staff: {
    id: "staff",
    label: "บุคลากร/อาจารย์",
    shortLabel: "บุคลากร",
    badge: "โหมดบุคลากรและอาจารย์ • Mock-up Pilot",
    greeting:
      "สวัสดีครับ พร้อมช่วยค้นหาข้อมูลระบบงานบุคลากร การจองห้องประชุม กองคลัง และข้อมูลร้านค้า/สถานที่ใกล้เคียงครับ",
    quickActions: [
      "ระบบจองห้องประชุมออนไลน์และงานสารบรรณกลาง",
      "ระบบ MJU ERP และเบิกจ่ายกองคลังเข้าที่ไหน?",
      "ขอเบอร์ติดต่อหน่วยงานและคณะภายใน ม.แม่โจ้",
      "เวลาเปิด-ปิดสำนักหอสมุดและสถานพยาบาล",
    ],
  },
  visitor: {
    id: "visitor",
    label: "ผู้มาติดต่อ/นักท่องเที่ยว",
    shortLabel: "ผู้มาติดต่อ",
    badge: "โหมดผู้มาติดต่อและท่องเที่ยว 3 ภาษา",
    greeting:
      "สวัสดีครับ ยินดีต้อนรับสู่ ม.แม่โจ้ และพื้นที่ท่องเที่ยวเชียงใหม่ ถามเส้นทาง จุดจอดรถ ร้านค้ารอบมอ หรือดอยสุเทพ/ม่อนแจ่มได้เลยครับ",
    quickActions: [
      "จะไปอาคารอำนวย ยศสุข ไปทางไหนครับ?",
      "จาก ม.แม่โจ้ ไปวัดพระธาตุดอยสุเทพหรือม่อนแจ่มยังไง?",
      "กาดหน้ามอ & ร้านอาหารรอบมหาวิทยาลัยเปิดกี่โมง?",
      "จุดจอดรถและงานเกษตรแม่โจ้ติดต่อตรงไหน?",
    ],
  },
};

const ROLE_LABELS_I18N: Record<
  AppLanguage,
  Record<UserRole, Omit<RoleMetadata, "quickActions"> & { externalQuickActions: string[]; campusQuickActions: string[] }>
> = {
  th: {
    student: {
      ...ROLE_CONFIGS.student,
      campusQuickActions: [
        "ปฏิทินลงทะเบียน และเพิ่ม-ถอน มจ.16 ทำยังไง?",
        "เช็กเกณฑ์ชั่วโมงกิจกรรมจบการศึกษา",
        "ข้อมูลทุนการศึกษาและ กยศ. ติดต่อที่ไหน?",
        "นั่งรถรางไปตึกเรียน / คณะวิทยาศาสตร์ยังไง?",
      ],
      externalQuickActions: [
        "กาดหน้ามอ & ร้านอาหารรอบมหาวิทยาลัยเปิดกี่โมง?",
        "แนะนำคาเฟ่อ่านหนังสือรอบ ม.แม่โจ้",
        "จาก ม.แม่โจ้ ไปม่อนแจ่มหรือประตูท่าแพยังไง?",
        "ร้านซักอบรีด & ถ่ายเอกสารหน้ามออยู่ตรงไหน?",
      ],
    },
    staff: {
      ...ROLE_CONFIGS.staff,
      campusQuickActions: ROLE_CONFIGS.staff.quickActions,
      externalQuickActions: [
        "ร้านอาหารและคาเฟ่แนะนำรอบมหาวิทยาลัยแม่โจ้",
        "วัดพระธาตุดอยสุเทพเปิด-ปิดกี่โมง?",
        "เส้นทางท่องเที่ยวแม่ริม-ม่อนแจ่มใกล้แม่โจ้",
        "จุดเช็กอินไนท์บาซาร์ & ถนนคนเดินท่าแพ",
      ],
    },
    visitor: {
      ...ROLE_CONFIGS.visitor,
      campusQuickActions: [
        "จะไปอาคารอำนวย ยศสุข ไปทางไหนครับ?",
        "จุดจอดรถและงานเกษตรแม่โจ้ติดต่อตรงไหน?",
        "ศูนย์อาหารกลางและโรงอาหารอยู่ที่ไหน?",
        "ไม่สบายหรือเจ็บป่วย ห้องพยาบาลอยู่ที่ไหน?",
      ],
      externalQuickActions: [
        "วัดพระธาตุดอยสุเทพเปิดกี่โมง ค่าเข้าเท่าไร?",
        "ม่อนแจ่ม & อ.แม่ริม เดินทางจากแม่โจ้ยังไง?",
        "ประตูท่าแพ & เชียงใหม่ไนท์บาซาร์เปิดวันไหนบ้าง?",
        "กาดหน้ามอ & ของกินรอบมหาวิทยาลัยแม่โจ้",
      ],
    },
  },
  en: {
    student: {
      id: "student",
      label: "Student",
      shortLabel: "Student",
      badge: "Student Mode • Mock-up Pilot",
      greeting:
        "Hi! Ask about MJU registration (MJ.16), campus shuttle trams, scholarships (Campus Mock-up), or nearby cafés and Chiang Mai attractions.",
      campusQuickActions: [
        "How does course registration and Add/Drop (MJ.16) work?",
        "What are the 16-activity / 40-hour graduation rules?",
        "Where is the Green Campus Shuttle tram stop?",
        "When does Smart Library open on weekends?",
      ],
      externalQuickActions: [
        "Where can I find street food or cafes near MJU front gate?",
        "How do I visit Wat Phra That Doi Suthep and what is the fee?",
        "How far is Mon Jam & Mae Rim from Maejo?",
        "When does Tha Phae Sunday Walking Street open?",
      ],
    },
    staff: {
      id: "staff",
      label: "Staff / Faculty",
      shortLabel: "Staff",
      badge: "Staff Mode • Mock-up Pilot",
      greeting:
        "Hello! Ask about meeting room booking, MJU ERP/payroll, campus directory (Pilot Dataset), or surrounding Chiang Mai services.",
      campusQuickActions: [
        "Where do staff book central meeting rooms?",
        "Where can I access MJU ERP and payroll slips?",
        "Faculty & university Call Center phone directory",
        "Campus health clinic opening hours",
      ],
      externalQuickActions: [
        "Recommend Co-working cafes near Maejo University",
        "Doi Suthep & Chiang Mai attraction hours for guests",
        "Mon Jam scenic route near Maejo",
        "Night Bazaar & Tha Phae Gate hours",
      ],
    },
    visitor: {
      id: "visitor",
      label: "Visitor / Tourist",
      shortLabel: "Visitor",
      badge: "Visitor & Tourism Mode (EN)",
      greeting:
        "Welcome to Chiang Mai & MJU Pilot Hub! Ask about campus buildings, surrounding shops, Doi Suthep, Mon Jam, or snap any Thai sign for an instant English summary.",
      campusQuickActions: [
        "How do visitors get to Amnuay Yotsuk Building or park at MJU?",
        "Where is the main canteen (Thoed Kasikorn)?",
        "How does the free campus electric tram work?",
        "Where is the campus health clinic?",
      ],
      externalQuickActions: [
        "How to visit Doi Suthep Temple & entry fee for foreigners?",
        "When is Tha Phae Sunday Walking Street & Night Bazaar?",
        "Where is Kad Na Mor front-gate street food?",
        "How to get to Mon Jam & Mae Rim from Maejo?",
      ],
    },
  },
  zh: {
    student: {
      id: "student",
      label: "在校学生",
      shortLabel: "学生",
      badge: "学生模式 • 校园试点与周边扩展",
      greeting:
        "你好！你可以用中文询问梅州大学选课退课（MJ.16）、校园摆渡车、图书馆时间，或校门口美食街与清迈景点信息。",
      campusQuickActions: [
        "选课和退课申请（MJ.16）怎么办理？",
        "校园免费电动摆渡车路线与时间",
        "图书馆平时和周末几点开放？",
        "校医院/医务室在哪里、几点开门？",
      ],
      externalQuickActions: [
        "学校正门夜市和周边平价美食在哪里？",
        "清迈素贴山双龙寺开放时间与门票",
        "从梅州大学去蒙占山/湄林方便吗？",
        "塔佩门周日夜市和长康路夜市时间",
      ],
    },
    staff: {
      id: "staff",
      label: "教职员工",
      shortLabel: "教职工",
      badge: "教职工模式 • 校园试点",
      greeting:
        "您好！可查询校内会议室预约、MJU ERP 财务与工资单系统、各学院联系电话，以及校园周边接待地点。",
      campusQuickActions: [
        "校内公共会议室如何在线预约？",
        "MJU ERP 与工资单系统入口在哪里？",
        "梅州大学各学院及服务中心电话",
        "校内医务室与体育中心开放时间",
      ],
      externalQuickActions: [
        "校门口适合办公的自习咖啡厅",
        "素贴山双龙寺参观须知与着装要求",
        "蒙占山生态旅游路线",
        "塔佩门与清迈夜市信息",
      ],
    },
    visitor: {
      id: "visitor",
      label: "访客 / 游客",
      shortLabel: "访客游客",
      badge: "访客与清迈旅游模式（中文）",
      greeting:
        "欢迎来到清迈与梅州大学！支持用中文咨询校园建筑、校门口美食街、双龙寺、蒙占山和夜市攻略，也可以在“拍照”页面直接拍泰文公告翻译。",
      campusQuickActions: [
        "访客停车与校园内主行政楼在哪里？",
        "校园主食堂（Thoed Kasikorn）怎么走？",
        "校内电动摆渡车怎么乘坐？",
        "校医院急救在哪里？",
      ],
      externalQuickActions: [
        "素贴山双龙寺开放时间、门票与交通方式？",
        "塔佩门周日夜市和长康路夜市几点开放？",
        "梅州大学门口美食夜市（Kad Na Mor）在哪？",
        "蒙占山和湄林风景点怎么去？",
      ],
    },
  },
};

export function getLocalizedRoleMeta(
  role: UserRole,
  lang: AppLanguage,
  scope: ScopeZone
): RoleMetadata {
  const entry = ROLE_LABELS_I18N[lang]?.[role] ?? ROLE_LABELS_I18N.th[role];
  const quickActions =
    scope === "external"
      ? entry.externalQuickActions
      : scope === "campus"
        ? entry.campusQuickActions
        : [entry.campusQuickActions[0], entry.campusQuickActions[2], entry.externalQuickActions[0], entry.externalQuickActions[1]];

  return {
    id: entry.id,
    label: entry.label,
    shortLabel: entry.shortLabel,
    badge: entry.badge,
    greeting: entry.greeting,
    quickActions,
  };
}

export const UI_COPY: Record<AppLanguage, LocalizedUiCopy> = {
  th: {
    shareLabel: "แชร์",
    copiedLabel: "คัดลอกแล้ว",
    scopeOptions: [
      { id: "all", label: "ทั้งหมด" },
      { id: "campus", label: "ในมอ (Pilot)" },
      { id: "external", label: "รอบมอ & เที่ยว" },
    ],
    navLabels: {
      chat: "แชต",
      snap: "สแกน",
      map: "แผนที่",
      portal: "หลังบ้าน",
    },
    chat: {
      currentMode: "โหมดปัจจุบัน",
      welcomeLabel: "เริ่มต้นสนทนา",
      suggestedLabel: "คำถามแนะนำสำหรับ",
      listenLabel: "ฟังเสียง",
      stopListenLabel: "หยุดฟัง",
      fastCacheLabel: "ตอบด่วน (Cache)",
      loadingLabel: "กำลังค้นหาข้อมูลจากชุดข้อมูลจำลอง & ระบบ...",
      listeningBanner: "กำลังฟังเสียง... พูดได้เลยครับ",
      inputPlaceholder: "พิมพ์ถามเรื่องในมอ ร้านค้ารอบมอ หรือที่เที่ยวเชียงใหม่...",
      openHoursPrefix: "เวลาทำการ",
      phonePrefix: "โทร",
      noticePrefix: "ประกาศ",
      viewOnMap: "ดูบนแผนที่",
      openGoogleMaps: "นำทาง Google Maps",
      speechTag: "th-TH",
      connectError: "ไม่สามารถเชื่อมต่อผู้ช่วย AI ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
      emptyReplyError: "ขออภัยครับ ไม่สามารถสร้างคำตอบได้ในขณะนี้",
      micPermissionError: "กรุณาอนุญาตการใช้งานไมโครโฟนในเบราว์เซอร์เพื่อพูดถามครับ",
      micNoSpeechError: "ไม่ได้ยินเสียงชัดเจน ลองกดไมโครโฟนและพูดใหม่อีกครั้งนะครับ",
      micUnsupportedError: "เบราว์เซอร์นี้ยังไม่รองรับการรับเสียง กรุณาพิมพ์ข้อความแทนนะครับ",
      startVoiceLabel: "พูดด้วยไมโครโฟน",
      stopVoiceLabel: "หยุดฟังเสียง",
      sendLabel: "ส่งข้อความ",
      workspace: {
        studentTitle: "Student Action Hub (ติดตามจบ & งาน)",
        studentActivities: "กิจกรรมจบฯ",
        studentDeadlines: "งาน/Deadline",
        studentNextTask: "งานถัดไป",
        calendarBtn: "ปฏิทิน",
        studentScanBtn: "สแกน -> ปฏิทิน",
        studentPortalBtn: "เปิด Student Portal",
        staffTitle: "Operations Console (คุมระบบสด)",
        staffDocs: "คลังความรู้",
        staffQueue: "รออนุมัติ",
        staffGaps: "AI ยังตอบไม่ได้",
        staffIngestBtn: "AI ถอดประกาศด่วน",
        staffOpsBtn: "คิว & เวลาเปิดอาคาร",
        visitorTitle: "Live Local Ops & แปลป้าย 3 ภาษา",
        visitorLiveBoard: "สถานะเปิด-ปิดสดตอนนี้",
        visitorSnapSignBtn: "สแกนป้าย -> 3 ภาษา",
        visitorMapBtn: "ดูแผนที่ & รถราง",
      },
    },
    snap: {
      title: "Snap & Ask — ถ่ายรูปป้าย/เอกสารแปลงเป็น Action",
      subtitlePrefix: "ถ่ายภาพประกาศ ม.แม่โจ้ ป้ายร้านค้า หรือป้ายสถานที่ท่องเที่ยว ระบบจะสรุปเป็นขั้นตอนพร้อมปฏิทินสำหรับ",
      pdpaNotice: "Zero Retention (PDPA): ประมวลผลใน RAM ชั่วคราว ไม่เก็บรูปลงระบบ",
      takePhoto: "ถ่ายรูป",
      uploadPhoto: "อัปโหลดรูป",
      analyzing: "กำลังอ่านและสกัดขั้นตอนจากภาพด้วย Gemini Vision...",
      summaryTitle: "สรุปเข้าใจง่าย",
      listen: "ฟัง",
      stop: "หยุด",
      whatToDo: "1. สิ่งที่ต้องทำ",
      whereToSubmit: "2. สถานที่ติดต่อ / พิกัด",
      deadline: "3. กำหนดส่ง / เวลาทำการ",
      checklistTitle: "รายการสิ่งที่ต้องเตรียม (กดติ๊กเช็กได้)",
      addCalendar: "เพิ่มแจ้งเตือนลง Google Calendar",
      savePortal: "บันทึกลงรายการต้องทำ (Student Portal)",
      savedPortal: "บันทึกลง Student Portal แล้ว",
      openPortalLink: "เปิดดูรายการใน Student Portal →",
      openGoogleMaps: "นำทางไปสถานที่ใน Google Maps",
      openCampusMap: "เปิดแผนที่ในแอป",
    },
    map: {
      scopeAriaLabel: "ขอบเขตข้อมูลแผนที่",
      pilotBanner: "Mock-up Dataset: ข้อมูลภายใน ม.แม่โจ้ + ร้านค้ารอบมอ & ท่องเที่ยวเชียงใหม่ (พร้อมขยายสเกลระดับประเทศ)",
      liveSimTitle: "Live Simulation (True NB-IoT GPS Concept)",
      tramMarkerTitle: "รถรางไฟฟ้า ม.แม่โจ้",
      atStop: "กำลังจอดรับ-ส่งที่",
      nextStop: "จุดจอดถัดไป",
      boarding: "จอดรับผู้โดยสาร",
      etaPrefix: "ถึงในอีก ",
      etaSuffix: " นาที",
      minShort: "นาที",
      noticePrefix: "ประกาศล่าสุด",
      openGoogleMaps: "นำทางด้วย Google Maps",
      viewPin: "ดูหมุด",
      categories: [
        { id: "all", label: "ทั้งหมด" },
        { id: "office", label: "สำนักงาน/ทะเบียน" },
        { id: "academic", label: "คณะ/ตึกเรียน" },
        { id: "library", label: "หอสมุด" },
        { id: "food", label: "ศูนย์อาหาร" },
        { id: "health", label: "พยาบาล" },
        { id: "sports", label: "กีฬา" },
        { id: "event", label: "งานเกษตร/ประชุม" },
        { id: "shop", label: "ร้านค้ารอบมอ" },
        { id: "tourism", label: "ท่องเที่ยวเชียงใหม่" },
      ],
    },
    portal: {
      title: "ศูนย์จัดการหลังบ้าน LocalOps AI",
      subtitle: "เข้าทดลองระบบจัดการข้อมูลสำหรับบุคลากรและนักศึกษาได้ทันทีแบบ 1-Click ไม่ต้องสร้างบัญชีล่วงหน้า",
      demoBadge: "V2 Demo Mode",
      checkingStorage: "กำลังตรวจสอบฐานข้อมูล...",
      firestoreConnected: "Cloud Firestore: เชื่อมต่อแล้ว",
      memoryMode: "Memory Demo Mode (ชั่วคราว)",
      authDemoOpen: "Demo Open",
      authTokenProtected: "Token Protected",
      storageNoteTitle: "หมายเหตุสถานะฐานข้อมูล",
      storageNoteBody: "ขณะนี้แอปทำงานบน Memory Store ชั่วคราว (ข้อมูลที่แก้ไขจะรีเซ็ตเมื่อรีสตาร์ตเซิร์ฟเวอร์) เนื่องจากยังไม่ได้เปิดใช้งาน Cloud Firestore API บนโปรเจกต์ Firebase แต่สามารถกดทดสอบทุกฟีเจอร์ได้ครบทันที",
      staffTitle: "ระบบหลังบ้านบุคลากร (Staff Portal)",
      staffDesc: "สกัดประกาศด้วย AI, อนุมัติข่าว, ดูช่องว่างคำถาม และปรับเวลาทำการ",
      staffStats: {
        docs: "คลังความรู้",
        queue: "คิวรออนุมัติ",
        gaps: "AI ยังตอบไม่ได้",
      },
      staffTags: {
        ingest: "AI Ingest",
        queue: "คิวอนุมัติข่าว",
        buildings: "แก้เวลาเปิดอาคาร",
      },
      studentTitle: "พอร์ทัลนักศึกษา (Student Portal)",
      studentDesc: "ติดตาม Deadline, นับชั่วโมงกิจกรรม 16/40 ชม. และส่งข่าวชมรม",
      studentStats: {
        tasks: "งานที่บันทึกไว้",
        activities: "กิจกรรมจบฯ",
        hours: "ชั่วโมงรวม",
      },
      securityTitle: "Demo Access vs Production Security",
      securityBody: "เวอร์ชันทดลองเปิดให้กดเข้าได้ทันทีเพื่อให้กรรมการและผู้ทดสอบใช้งานได้ครบทุกขั้นตอน ส่วนระบบจริงจะบังคับล็อกอินผ่านอีเมลมหาวิทยาลัย (@mju.ac.th / Firebase Auth RBAC) และตรวจสอบสิทธิ์ฝั่งเซิร์ฟเวอร์ทุกคำขอ",
    },
    staffPortal: {
      backToHub: "พอร์ทัลหลัก",
      switchStudent: "สลับฝั่งนักศึกษา",
      title: "หลังบ้านบุคลากร (Staff Portal)",
      subtitle: "จัดการฐานความรู้ AI, ตรวจสอบข่าวชมรม, ดูคำถามตกหล่น และเวลาอาคาร",
      loading: "กำลังโหลดข้อมูล...",
      loadError: "ไม่สามารถโหลดข้อมูลหลังบ้านบุคลากรได้",
      tokenLabel: "รหัสผ่านเจ้าหน้าที่ (STAFF_ADMIN_SECRET)",
      tokenPlaceholder: "ใส่รหัสลับเพื่อยืนยันสิทธิ์การแก้ไข...",
      authRequiredError: "ระบบเปิดโหมดป้องกันสิทธิ์ (Token Protected) กรุณากรอกรหัสเจ้าหน้าที่ที่ถูกต้อง",
      tabs: {
        ingest: "นำเข้า AI",
        queue: "คลัง",
        analytics: "สถิติ",
        buildings: "อาคาร",
      },
      categories: {
        academic: "วิชาการ/ทะเบียน",
        activity: "กิจกรรม/ชมรม",
        scholarship: "ทุนการศึกษา",
        transport: "รถราง/เดินทาง",
        campus: "สถานที่/บริการ",
        staff: "งานบุคลากร",
        visitor: "ผู้มาติดต่อ",
        health: "สุขภาพ/พยาบาล",
        shop: "ร้านค้าชุมชน/รอบมอ",
        tourism: "ท่องเที่ยว/ภายนอก",
      },
      roles: [
        { id: "student", label: "นักศึกษา" },
        { id: "staff", label: "บุคลากร" },
        { id: "visitor", label: "ผู้มาติดต่อ" },
      ],
      ingest: {
        heading: "1. อัปโหลดประกาศให้ AI สกัดลงฐานความรู้",
        fillSampleBtn: "เติมตัวอย่างประกาศ",
        textareaPlaceholder: "วางข้อความประกาศ ทุนการศึกษา กำหนดการลงทะเบียน หรือข่าวประชาสัมพันธ์...",
        imageMaxSizeError: "ไฟล์ภาพต้องมีขนาดไม่เกิน 4MB",
        imageAttachedPrefix: "แนบภาพแล้ว: ",
        uploadImageHint: "หรือแนบรูปภาพ/โปสเตอร์ประกาศ (ไม่เกิน 4MB)",
        emptyInputError: "กรุณาใส่ข้อความประกาศหรืออัปโหลดรูปภาพก่อน",
        runBtn: "สกัดข้อมูลด้วย Gemini AI",
        runningBtn: "AI กำลังสกัดโครงสร้างประกาศ...",
        elapsedHint: "ใช้เวลาไปแล้ว",
        cancelBtn: "ยกเลิก",
        cancelledMsg: "ยกเลิกการสกัดข้อมูลประกาศแล้ว",
        timeoutError: "การสกัดข้อมูลใช้เวลานานเกิน 25 วินาที กรุณาลองใหม่อีกครั้งหรือลดขนาดภาพ",
        extractFailError: "AI สกัดข้อมูลไม่สำเร็จ",
        connectFailError: "เชื่อมต่อบริการ AI ไม่สำเร็จ",
        extractSuccess: "AI สกัดโครงสร้างข้อมูลเรียบร้อย ตรวจสอบและกดเผยแพร่ได้เลย",
        draftHeading: "ร่างข้อมูลที่ AI สกัดได้ (ตรวจสอบ/แก้ไขก่อนเผยแพร่)",
        draftTitleLabel: "หัวข้อประกาศ",
        zoneLabel: "โซนข้อมูล (Scale Scope)",
        zoneCampus: "ใน ม.แม่โจ้ (Pilot)",
        zoneExternal: "รอบมอ & ท่องเที่ยวภายนอก",
        expiresLabel: "วันหมดอายุ (TTL)",
        categoryLabel: "หมวดหมู่",
        rolesLabel: "กลุ่มเป้าหมาย",
        contentLabel: "เนื้อหาสรุปให้ AI ตอบ",
        keywordsLabel: "คำค้นหา (คั่นด้วยลูกน้ำ)",
        publishBtn: "ยืนยันเผยแพร่ลงฐานความรู้",
        publishFailError: "เผยแพร่ข้อมูลไม่สำเร็จ",
        publishConnectError: "บันทึกข้อมูลลงฐานความรู้ไม่สำเร็จ",
        publishSuccessPrefix: "เผยแพร่ \"",
        publishSuccessSuffix: "\" ลงฐานความรู้เรียบร้อย ตอนนี้แชท AI สามารถตอบคำถามเรื่องนี้ได้ทันที",
      },
      queue: {
        pendingHeading: "คิวข่าวจากนักศึกษา/ชมรม",
        emptyPending: "ยังไม่มีข่าวรออนุมัติในขณะนี้",
        submitterPrefix: "ผู้ส่ง:",
        expiresPrefix: "หมดอายุ",
        approveBtn: "อนุมัติเผยแพร่",
        rejectBtn: "ไม่อนุมัติ",
        reviewFailError: "อัปเดตสถานะคำขอไม่สำเร็จ",
        approvedMsg: "อนุมัติและเพิ่มข่าวเข้าฐานความรู้ AI แล้ว",
        rejectedMsg: "ปฏิเสธคำขอแล้ว",
        kbHeading: "คลังความรู้ในระบบ",
        searchPlaceholder: "ค้นหาหัวข้อหรือเนื้อหา...",
        filterAll: "ทั้งหมด",
        filterVerified: "ใช้งานอยู่",
        filterExpired: "หมดอายุแล้ว",
        statusExpired: "หมดอายุ",
        statusVerified: "Verified",
        enableBtn: "เปิดใช้งาน",
        expireBtn: "ตั้งเป็นหมดอายุ",
        statusFailError: "เปลี่ยนสถานะเอกสารไม่สำเร็จ",
        docDisabledMsg: "ปิดใช้งานประกาศเรียบร้อยแล้ว (AI จะไม่นำมาตอบ)",
        docEnabledMsg: "เปิดใช้งานประกาศอีกครั้งแล้ว",
      },
      analytics: {
        totalQueries: "คำถามสะสม",
        answeredRate: "คลังมีคำตอบ",
        cacheHit: "Cache Hit",
        gapsHeading: "คำถามที่ AI ยังไม่มีข้อมูลในคลัง (Knowledge Gaps)",
        emptyGaps: "ยังไม่มีคำถามที่ตกหล่นในระบบ",
        rolePrefix: "บทบาท:",
        fillGapBtn: "เติมข้อมูลแก้ช่องว่าง",
        gapTemplatePrefix: "ข้อมูลตอบคำถามเรื่อง \"",
        gapTemplateSuffix: "\": [ระบุรายละเอียดสถานที่ เวลา และขั้นตอนที่นี่]",
        topHeading: "คำถามที่พบบ่อย",
        emptyTop: "ยังไม่มีประวัติคำถาม",
        countSuffix: "ครั้ง",
      },
      buildings: {
        heading: "เวลาเปิด-ปิดอาคารและประกาศชั่วคราว (Time-Aware)",
        noticePrefix: "ประกาศ:",
        editBtn: "แก้ไข",
        hoursLabel: "เวลาทำการ (เช่น จ.-ศ. 08:30-16:30 หรือ ปิดชั่วคราว)",
        phoneLabel: "เบอร์ติดต่อ",
        tempNoticeLabel: "ประกาศชั่วคราว (แสดงบนแผนที่ทันที)",
        tempNoticePlaceholder: "เช่น ปิดทำการช่วงซ้อมรับปริญญา 13:00-16:00",
        saveBtn: "บันทึก",
        cancelBtn: "ยกเลิก",
        saveFailError: "บันทึกเวลาทำการอาคารไม่สำเร็จ",
        saveSuccessMsg: "อัปเดตเวลาเปิด-ปิดและประกาศชั่วคราวเรียบร้อย (ซิงก์กับหน้าแผนที่และแชท AI ทันที)",
      },
    },
    studentPortal: {
      backToHub: "พอร์ทัลหลัก",
      switchStaff: "สลับฝั่งบุคลากร",
      title: "พอร์ทัลนักศึกษา (Student Portal)",
      subtitle: "เช็กงานจาก Snap/แชท สะสมกิจกรรมจบการศึกษา และส่งข่าวชมรม",
      loading: "กำลังโหลดข้อมูลนักศึกษา...",
      loadError: "ไม่สามารถโหลดข้อมูลพอร์ทัลนักศึกษาได้",
      tabs: {
        tasks: "Deadline",
        activities: "กิจกรรม",
        submit: "ส่งข่าวชมรม",
      },
      tasks: {
        formHeading: "เพิ่มงานหรือกำหนดส่งใหม่",
        titlePlaceholder: "ชื่องาน เช่น ยื่นคำร้อง กยศ. เทอม 2",
        wherePlaceholder: "สถานที่ส่ง (ไม่บังคับ)",
        checklistPlaceholder: "เอกสารที่ต้องเตรียม (คั่นด้วยลูกน้ำ เช่น สำเนาบัตร, ใบรับรอง)",
        addBtn: "เพิ่มรายการ Deadline",
        emptyTitleError: "กรุณากรอกชื่องานหรือเรื่องที่ต้องทำ",
        addFailError: "เพิ่มรายการไม่สำเร็จ",
        addSuccess: "บันทึกรายการ Deadline เรียบร้อย",
        deleteSuccess: "ลบรายการเรียบร้อย",
        emptyList: "ยังไม่มีรายการที่บันทึกไว้ ลองถ่ายภาพประกาศที่หน้าสแกน แล้วกดบันทึกลงพอร์ทัลได้เลย",
        wherePrefix: "สถานที่:",
        deadlinePrefix: "กำหนดส่ง:",
        prepPrefix: "สิ่งที่ต้องเตรียม:",
        addCalendarBtn: "เพิ่มลง Google Calendar",
        deleteAriaLabel: "ลบรายการ",
      },
      activities: {
        progressHeading: "ความคืบหน้ากิจกรรมบังคับจบการศึกษา",
        countLabel: "จำนวนกิจกรรม",
        countUnit: "กิจกรรม",
        hoursLabel: "จำนวนชั่วโมงสะสม",
        hoursUnit: "ชั่วโมง",
        formHeading: "บันทึกกิจกรรมที่เข้าร่วมแล้ว",
        titlePlaceholder: "ชื่อกิจกรรม เช่น จิตอาสาปลูกต้นไม้รอบอ่างเก็บน้ำ",
        hoursPlaceholder: "ชม.",
        addBtn: "บันทึกชั่วโมงกิจกรรม",
        emptyTitleError: "กรุณากรอกชื่อกิจกรรม",
        addFailError: "บันทึกกิจกรรมไม่สำเร็จ",
        addSuccess: "บันทึกชั่วโมงกิจกรรมเรียบร้อย",
        hoursBadgeUnit: "ชม.",
        categories: [
          { value: "จิตอาสาและบำเพ็ญประโยชน์", label: "จิตอาสาและบำเพ็ญประโยชน์" },
          { value: "วิชาการและทักษะอาชีพ", label: "วิชาการและทักษะอาชีพ" },
          { value: "กีฬาและนันทนาการ", label: "กีฬาและนันทนาการ" },
          { value: "ศิลปวัฒนธรรมและสิ่งแวดล้อม", label: "ศิลปวัฒนธรรมและสิ่งแวดล้อม" },
        ],
      },
      submit: {
        formHeading: "ส่งข่าวกิจกรรมชมรมให้บุคลากรอนุมัติ",
        fillSampleBtn: "เติมตัวอย่างข่าวชมรม",
        noticeInfoPrefix: "ข่าวที่ส่งจะเข้าสู่ ",
        noticeInfoBold: "คิวรออนุมัติของ Staff",
        noticeInfoSuffix: " เพื่อตรวจสอบความถูกต้องก่อนเปิดให้ AI นำไปตอบคำถามนักศึกษาคนอื่น",
        titlePlaceholder: "หัวข้อข่าว / ชื่อกิจกรรม",
        submitterPlaceholder: "ชื่อชมรม หรือ ชื่อนักศึกษาผู้ส่ง",
        contentPlaceholder: "รายละเอียดกิจกรรม วัน-เวลา สถานที่ วิธีลงทะเบียน...",
        submitBtn: "ส่งเข้าคิวรออนุมัติ",
        emptyFieldsError: "กรุณากรอกหัวข้อและรายละเอียดกิจกรรม",
        submitFailError: "ส่งข่าวไม่สำเร็จ",
        submitSuccess: "ส่งข่าวเข้าคิวรออนุมัติเรียบร้อย สามารถสลับไปดูฝั่ง Staff เพื่อลองกดอนุมัติได้ทันที",
        defaultSubmitter: "ตัวแทนชมรมนักศึกษา",
        categories: [
          { value: "activity", label: "กิจกรรม/ชมรม" },
          { value: "scholarship", label: "ทุน/สวัสดิการ" },
          { value: "academic", label: "วิชาการ" },
        ],
        listHeading: "สถานะข่าวที่ส่งไปแล้ว",
        goApproveLink: "ไปอนุมัติในฝั่ง Staff",
        byPrefix: "โดย",
        statusApproved: "อนุมัติแล้ว",
        statusRejected: "ไม่อนุมัติ",
        statusPending: "รออนุมัติ",
      },
    },
  },
  en: {
    shareLabel: "Share",
    copiedLabel: "Copied",
    scopeOptions: [
      { id: "all", label: "All Areas" },
      { id: "campus", label: "Campus (Pilot)" },
      { id: "external", label: "Shops & Tourism" },
    ],
    navLabels: {
      chat: "Chat",
      snap: "Snap",
      map: "Map",
      portal: "Portal",
    },
    chat: {
      currentMode: "Active Role",
      welcomeLabel: "Welcome",
      suggestedLabel: "Suggested prompts for ",
      listenLabel: "Listen",
      stopListenLabel: "Stop",
      fastCacheLabel: "Fast Cache",
      loadingLabel: "Searching verified dataset...",
      listeningBanner: "Listening... Speak clearly now",
      inputPlaceholder: "Ask about MJU campus, nearby shops, or Chiang Mai tourism...",
      openHoursPrefix: "Hours",
      phonePrefix: "Tel",
      noticePrefix: "Notice",
      viewOnMap: "View on Map",
      openGoogleMaps: "Google Maps",
      speechTag: "en-US",
      connectError: "Unable to connect to the AI assistant right now. Please try again.",
      emptyReplyError: "Sorry, I could not generate a response right now.",
      micPermissionError: "Please allow microphone access in your browser to use voice input.",
      micNoSpeechError: "Could not hear clearly. Please tap the microphone and try again.",
      micUnsupportedError: "Voice input is not supported in this browser. Please type your message instead.",
      startVoiceLabel: "Voice input",
      stopVoiceLabel: "Stop listening",
      sendLabel: "Send message",
      workspace: {
        studentTitle: "Student Action Hub",
        studentActivities: "Activities",
        studentDeadlines: "Saved Tasks",
        studentNextTask: "Next deadline",
        calendarBtn: "Calendar",
        studentScanBtn: "Snap -> Calendar",
        studentPortalBtn: "Open Student Portal",
        staffTitle: "Operations Console (Live Control)",
        staffDocs: "Knowledge",
        staffQueue: "Pending Queue",
        staffGaps: "AI Gaps",
        staffIngestBtn: "AI Notice Ingest",
        staffOpsBtn: "Queue & Building Hours",
        visitorTitle: "Live Area Status & Thai Sign Snap",
        visitorLiveBoard: "Live Open/Closed Now",
        visitorSnapSignBtn: "Snap Sign -> EN",
        visitorMapBtn: "Live Map & Shuttle",
      },
    },
    snap: {
      title: "Snap & Ask — Thai Signs & Notices to Actions",
      subtitlePrefix: "Upload or snap any Thai campus form, shop sign, or tourist notice for instant English action steps for ",
      pdpaNotice: "Zero Retention (PDPA): Processed in RAM only, images are never stored.",
      takePhoto: "Camera",
      uploadPhoto: "Upload Image",
      analyzing: "Extracting actions & translating with Gemini Vision...",
      summaryTitle: "Quick Summary",
      listen: "Listen",
      stop: "Stop",
      whatToDo: "1. What to Do",
      whereToSubmit: "2. Location / Counter",
      deadline: "3. Deadline / Hours",
      checklistTitle: "Interactive Preparation Checklist",
      addCalendar: "Add Reminder to Google Calendar",
      savePortal: "Save to Student Portal Tasks",
      savedPortal: "Saved to Student Portal",
      openPortalLink: "Open Student Portal →",
      openGoogleMaps: "Navigate in Google Maps",
      openCampusMap: "Open In-App Map",
    },
    map: {
      scopeAriaLabel: "Map area scope",
      pilotBanner: "Mock-up Pilot Dataset: MJU Campus + Surrounding Shops & Chiang Mai Tourism (Scalable Architecture)",
      liveSimTitle: "Campus Shuttle Live Simulation",
      tramMarkerTitle: "MJU Electric Shuttle",
      atStop: "Currently boarding at",
      nextStop: "Next stop",
      boarding: "Boarding now",
      etaPrefix: "~",
      etaSuffix: " min",
      minShort: "min",
      noticePrefix: "Latest Notice",
      openGoogleMaps: "Navigate with Google Maps",
      viewPin: "Focus",
      categories: [
        { id: "all", label: "All" },
        { id: "office", label: "Offices" },
        { id: "academic", label: "Faculties" },
        { id: "library", label: "Library" },
        { id: "food", label: "Food" },
        { id: "health", label: "Clinic" },
        { id: "sports", label: "Sports" },
        { id: "event", label: "Events" },
        { id: "shop", label: "Around-MJU Shops" },
        { id: "tourism", label: "Tourism" },
      ],
    },
    portal: {
      title: "LocalOps AI Management Portals",
      subtitle: "Explore Staff and Student operations tools instantly with 1-Click access — no sign-up required.",
      demoBadge: "V2 Demo Mode",
      checkingStorage: "Checking storage status...",
      firestoreConnected: "Cloud Firestore: Connected",
      memoryMode: "Memory Demo Mode (Temporary)",
      authDemoOpen: "Demo Open",
      authTokenProtected: "Token Protected",
      storageNoteTitle: "Storage Mode Notice",
      storageNoteBody: "This deployment is currently running on a temporary in-memory store (edits reset on server restart) because the Cloud Firestore API is not yet enabled on the Firebase project. All features work immediately for testing.",
      staffTitle: "Staff Operations Portal",
      staffDesc: "AI notice ingestion, news approval queue, AI knowledge gaps, and live building hours.",
      staffStats: {
        docs: "Knowledge Docs",
        queue: "Pending Queue",
        gaps: "AI Gaps",
      },
      staffTags: {
        ingest: "AI Ingest",
        queue: "Approval Queue",
        buildings: "Building Hours",
      },
      studentTitle: "Student Action Portal",
      studentDesc: "Track saved deadlines, monitor 16/40 graduation activity hours, and submit club notices.",
      studentStats: {
        tasks: "Saved Tasks",
        activities: "Activities",
        hours: "Total Hours",
      },
      securityTitle: "Demo Access vs Production Security",
      securityBody: "Demo access is open in 1-Click so judges and testers can verify every workflow right away. Production deployments enforce university SSO (@mju.ac.th / Firebase Auth RBAC) and server-side token validation.",
    },
    staffPortal: {
      backToHub: "Portal Hub",
      switchStudent: "Student Portal",
      title: "Staff Operations Portal",
      subtitle: "Manage AI knowledge base, approve club news, review knowledge gaps, and update building hours.",
      loading: "Loading staff data...",
      loadError: "Unable to load Staff Portal data.",
      tokenLabel: "Staff Admin Secret (STAFF_ADMIN_SECRET)",
      tokenPlaceholder: "Enter staff secret token to authorize writes...",
      authRequiredError: "Token Protected mode is active. Please enter a valid staff secret token.",
      tabs: {
        ingest: "AI Ingest",
        queue: "Library",
        analytics: "Analytics",
        buildings: "Buildings",
      },
      categories: {
        academic: "Academic / Registrar",
        activity: "Activities / Clubs",
        scholarship: "Scholarships",
        transport: "Shuttle / Transport",
        campus: "Campus Services",
        staff: "Staff Operations",
        visitor: "Visitors",
        health: "Health / Clinic",
        shop: "Around-MJU Shops",
        tourism: "Tourism / External",
      },
      roles: [
        { id: "student", label: "Student" },
        { id: "staff", label: "Staff" },
        { id: "visitor", label: "Visitor" },
      ],
      ingest: {
        heading: "1. Extract Notice into Knowledge Base with AI",
        fillSampleBtn: "Fill Sample Notice",
        textareaPlaceholder: "Paste an announcement, scholarship notice, registration schedule, or news text...",
        imageMaxSizeError: "Image file size must not exceed 4 MB.",
        imageAttachedPrefix: "Image attached: ",
        uploadImageHint: "Or attach a notice photo / poster (max 4 MB)",
        emptyInputError: "Please enter notice text or attach an image first.",
        runBtn: "Extract with Gemini AI",
        runningBtn: "Extracting structured data with AI...",
        elapsedHint: "Elapsed",
        cancelBtn: "Cancel",
        cancelledMsg: "AI extraction cancelled.",
        timeoutError: "AI extraction timed out after 25s. Please try again or use a smaller image.",
        extractFailError: "AI extraction failed.",
        connectFailError: "Unable to connect to the AI ingest service.",
        extractSuccess: "AI extracted structured fields. Review below and publish when ready.",
        draftHeading: "Extracted Knowledge Draft (Review before publishing)",
        draftTitleLabel: "Notice Title",
        zoneLabel: "Zone (Scale Scope)",
        zoneCampus: "MJU Campus (Pilot)",
        zoneExternal: "Around-MJU & Tourism",
        expiresLabel: "Expiration Date (TTL)",
        categoryLabel: "Category",
        rolesLabel: "Target Roles",
        contentLabel: "Summary Content for AI Chat",
        keywordsLabel: "Keywords (comma-separated)",
        publishBtn: "Publish to Knowledge Base",
        publishFailError: "Failed to publish document.",
        publishConnectError: "Failed to save document to knowledge base.",
        publishSuccessPrefix: "Published \"",
        publishSuccessSuffix: "\" to the knowledge base. AI Chat can answer questions about it immediately.",
      },
      queue: {
        pendingHeading: "Student / Club Submissions Queue",
        emptyPending: "No pending submissions right now.",
        submitterPrefix: "Submitted by:",
        expiresPrefix: "Expires",
        approveBtn: "Approve & Publish",
        rejectBtn: "Reject",
        reviewFailError: "Failed to update submission status.",
        approvedMsg: "Approved and added to the AI knowledge base.",
        rejectedMsg: "Submission rejected.",
        kbHeading: "Knowledge Base Entries",
        searchPlaceholder: "Search title or content...",
        filterAll: "All",
        filterVerified: "Active",
        filterExpired: "Expired",
        statusExpired: "Expired",
        statusVerified: "Verified",
        enableBtn: "Re-enable",
        expireBtn: "Mark Expired",
        statusFailError: "Failed to update document status.",
        docDisabledMsg: "Notice disabled (AI will no longer cite it).",
        docEnabledMsg: "Notice re-enabled for AI retrieval.",
      },
      analytics: {
        totalQueries: "Total Queries",
        answeredRate: "Answered Rate",
        cacheHit: "Cache Hit",
        gapsHeading: "Unanswered Questions (Knowledge Gaps)",
        emptyGaps: "No knowledge gaps logged yet.",
        rolePrefix: "Role:",
        fillGapBtn: "Fill Knowledge Gap",
        gapTemplatePrefix: "Verified answer for \"",
        gapTemplateSuffix: "\": [Add location, opening hours, and steps here]",
        topHeading: "Frequent Queries",
        emptyTop: "No query logs yet.",
        countSuffix: "times",
      },
      buildings: {
        heading: "Building Hours & Temporary Notices (Time-Aware)",
        noticePrefix: "Notice:",
        editBtn: "Edit",
        hoursLabel: "Opening hours (e.g. Mon-Fri 08:30-16:30 or Closed)",
        phoneLabel: "Phone Number",
        tempNoticeLabel: "Temporary Notice (shown live on Map & Chat)",
        tempNoticePlaceholder: "e.g. Closed 13:00-16:00 for graduation rehearsal",
        saveBtn: "Save",
        cancelBtn: "Cancel",
        saveFailError: "Failed to update building hours.",
        saveSuccessMsg: "Building hours and temporary notice updated (synced with Map & AI Chat).",
      },
    },
    studentPortal: {
      backToHub: "Portal Hub",
      switchStaff: "Staff Portal",
      title: "Student Action Portal",
      subtitle: "Manage deadlines from Snap/Chat, track graduation activity hours, and submit club news.",
      loading: "Loading student portal...",
      loadError: "Unable to load Student Portal data.",
      tabs: {
        tasks: "Deadlines",
        activities: "Activities",
        submit: "Club News",
      },
      tasks: {
        formHeading: "Add New Task or Deadline",
        titlePlaceholder: "Task title, e.g. Submit SLF loan form Term 2",
        wherePlaceholder: "Location (optional)",
        checklistPlaceholder: "Required items (comma-separated, e.g. Student ID, Form)",
        addBtn: "Add Deadline Task",
        emptyTitleError: "Please enter a task title.",
        addFailError: "Failed to add task.",
        addSuccess: "Deadline task saved.",
        deleteSuccess: "Task deleted.",
        emptyList: "No saved tasks yet. Snap any campus notice and save it straight to your portal.",
        wherePrefix: "Location:",
        deadlinePrefix: "Deadline:",
        prepPrefix: "Required items:",
        addCalendarBtn: "Add to Google Calendar",
        deleteAriaLabel: "Delete task",
      },
      activities: {
        progressHeading: "Graduation Activity Progress",
        countLabel: "Activities Completed",
        countUnit: "activities",
        hoursLabel: "Accumulated Hours",
        hoursUnit: "hours",
        formHeading: "Log Completed Activity",
        titlePlaceholder: "Activity title, e.g. Campus Eco-Volunteer Tree Planting",
        hoursPlaceholder: "Hrs",
        addBtn: "Log Activity Hours",
        emptyTitleError: "Please enter an activity title.",
        addFailError: "Failed to save activity.",
        addSuccess: "Activity hours recorded.",
        hoursBadgeUnit: "hrs",
        categories: [
          { value: "จิตอาสาและบำเพ็ญประโยชน์", label: "Volunteering & Community Service" },
          { value: "วิชาการและทักษะอาชีพ", label: "Academic & Career Skills" },
          { value: "กีฬาและนันทนาการ", label: "Sports & Recreation" },
          { value: "ศิลปวัฒนธรรมและสิ่งแวดล้อม", label: "Arts, Culture & Environment" },
        ],
      },
      submit: {
        formHeading: "Submit Club News for Staff Approval",
        fillSampleBtn: "Fill Sample Club News",
        noticeInfoPrefix: "Submitted notices enter the ",
        noticeInfoBold: "Staff Approval Queue",
        noticeInfoSuffix: " for verification before AI shares them with other students.",
        titlePlaceholder: "News title / Event name",
        submitterPlaceholder: "Club name or student submitter",
        contentPlaceholder: "Event details, date/time, location, how to register...",
        submitBtn: "Submit for Approval",
        emptyFieldsError: "Please enter both a title and event details.",
        submitFailError: "Failed to submit notice.",
        submitSuccess: "Submitted to the approval queue! You can switch to Staff Portal to approve it.",
        defaultSubmitter: "Student Club Representative",
        categories: [
          { value: "activity", label: "Activities / Clubs" },
          { value: "scholarship", label: "Scholarships / Welfare" },
          { value: "academic", label: "Academic" },
        ],
        listHeading: "Submitted Notices Status",
        goApproveLink: "Approve in Staff Portal",
        byPrefix: "By",
        statusApproved: "Approved",
        statusRejected: "Rejected",
        statusPending: "Pending",
      },
    },
  },
  zh: {
    shareLabel: "分享",
    copiedLabel: "已复制",
    scopeOptions: [
      { id: "all", label: "全部区域" },
      { id: "campus", label: "校内试点" },
      { id: "external", label: "周边与旅游" },
    ],
    navLabels: {
      chat: "对话",
      snap: "拍照翻译",
      map: "地图",
      portal: "管理后台",
    },
    chat: {
      currentMode: "当前身份",
      welcomeLabel: "欢迎咨询",
      suggestedLabel: "推荐问题：",
      listenLabel: "朗读",
      stopListenLabel: "停止",
      fastCacheLabel: "快速缓存",
      loadingLabel: "正在检索核实数据库...",
      listeningBanner: "正在聆听... 请说话",
      inputPlaceholder: "输入关于梅州大学、校门美食或清迈旅游的问题...",
      openHoursPrefix: "开放时间",
      phonePrefix: "电话",
      noticePrefix: "最新公告",
      viewOnMap: "在地图查看",
      openGoogleMaps: "Google 地图导航",
      speechTag: "zh-CN",
      connectError: "暂时无法连接 AI 助手，请稍后重试。",
      emptyReplyError: "抱歉，当前无法生成回复。",
      micPermissionError: "请在浏览器中允许使用麦克风以启用语音输入。",
      micNoSpeechError: "未能清晰识别语音，请点击麦克风后重试。",
      micUnsupportedError: "当前浏览器不支持语音输入，请改用文字输入。",
      startVoiceLabel: "语音输入",
      stopVoiceLabel: "停止语音",
      sendLabel: "发送消息",
      workspace: {
        studentTitle: "学生行动中心",
        studentActivities: "毕业活动",
        studentDeadlines: "待办截止",
        studentNextTask: "最近任务",
        calendarBtn: "日历",
        studentScanBtn: "拍照识图 -> 日历",
        studentPortalBtn: "打开学生后台",
        staffTitle: "运营管理控制台（实时同步）",
        staffDocs: "知识库",
        staffQueue: "待审核",
        staffGaps: "知识盲区",
        staffIngestBtn: "AI 录入公告",
        staffOpsBtn: "审核与营业时间",
        visitorTitle: "实时营业状态 & 泰文告示牌翻译",
        visitorLiveBoard: "当前实时开放状态",
        visitorSnapSignBtn: "拍泰文 -> 中文行动",
        visitorMapBtn: "实时地图与校车",
      },
    },
    snap: {
      title: "拍照识图 — 泰文告示牌转中文行动清单",
      subtitlePrefix: "拍摄泰文校园通知、店铺菜单或景点路牌，AI 将自动翻译并提取待办步骤与日历提醒，当前角色：",
      pdpaNotice: "隐私保护 (PDPA)：图片仅在内存即时处理，绝不保存原图。",
      takePhoto: "拍照",
      uploadPhoto: "上传图片",
      analyzing: "Gemini Vision 正在识别并翻译图片要点...",
      summaryTitle: "中文要点速览",
      listen: "播报",
      stop: "停止",
      whatToDo: "1. 需要做什么",
      whereToSubmit: "2. 办理地点 / 场所",
      deadline: "3. 截止日期 / 营业时间",
      checklistTitle: "准备事项清单（可勾选）",
      addCalendar: "添加到 Google 日历",
      savePortal: "保存到学生待办 (Student Portal)",
      savedPortal: "已保存至学生后台",
      openPortalLink: "前往学生后台查看 →",
      openGoogleMaps: "在 Google 地图导航",
      openCampusMap: "打开应用内地图",
    },
    map: {
      scopeAriaLabel: "地图区域范围",
      pilotBanner: "模拟试点数据：梅州大学校内场所 + 周边商业与清迈旅游景点（支持全国景区扩展）",
      liveSimTitle: "校内电动摆渡车实时模拟",
      tramMarkerTitle: "梅州大学电动摆渡车",
      atStop: "当前停靠站",
      nextStop: "下一站",
      boarding: "正在停靠",
      etaPrefix: "约 ",
      etaSuffix: " 分钟到达",
      minShort: "分钟",
      noticePrefix: "临时公告",
      openGoogleMaps: "使用 Google 地图导航",
      viewPin: "查看",
      categories: [
        { id: "all", label: "全部" },
        { id: "office", label: "行政/教务" },
        { id: "academic", label: "学院/教学楼" },
        { id: "library", label: "图书馆" },
        { id: "food", label: "食堂" },
        { id: "health", label: "医务室" },
        { id: "sports", label: "体育场馆" },
        { id: "event", label: "会议中心" },
        { id: "shop", label: "周边商圈" },
        { id: "tourism", label: "清迈景点" },
      ],
    },
    portal: {
      title: "LocalOps AI 管理后台中心",
      subtitle: "一键直达教职工与学生后台体验全部功能，无需提前注册账号。",
      demoBadge: "V2 演示模式",
      checkingStorage: "正在检查数据库状态...",
      firestoreConnected: "Cloud Firestore：已连接",
      memoryMode: "内存演示模式（临时存储）",
      authDemoOpen: "Demo Open",
      authTokenProtected: "Token Protected",
      storageNoteTitle: "存储状态说明",
      storageNoteBody: "当前应用运行在临时内存存储模式下（服务器重启后修改将重置），因 Firebase 项目尚未启用 Cloud Firestore API，但所有后台与审核功能均可立即完整体验。",
      staffTitle: "教职工管理后台 (Staff Portal)",
      staffDesc: "AI 公告结构化录入、社团新闻审核、知识盲区分析及实时建筑开放时间管理。",
      staffStats: {
        docs: "知识库条目",
        queue: "待审核队列",
        gaps: "AI 知识盲区",
      },
      staffTags: {
        ingest: "AI 录入",
        queue: "新闻审核",
        buildings: "营业时间管理",
      },
      studentTitle: "学生个人后台 (Student Portal)",
      studentDesc: "追踪待办截止日期、统计 16 次 / 40 小时毕业活动进度并提交社团新闻。",
      studentStats: {
        tasks: "已存待办",
        activities: "毕业活动",
        hours: "累计学时",
      },
      securityTitle: "演示免登录模式与生产环境安全说明",
      securityBody: "演示版本开放一键直达以便评委测试全流程；生产环境将强制校验大学邮箱登录（@mju.ac.th / Firebase Auth RBAC）及服务端写操作鉴权。",
    },
    staffPortal: {
      backToHub: "返回后台中心",
      switchStudent: "切换学生端",
      title: "教职工管理后台 (Staff Portal)",
      subtitle: "管理 AI 知识库、审核社团新闻、查看提问盲区及维护建筑开放时间。",
      loading: "正在加载后台数据...",
      loadError: "无法加载教职工后台数据。",
      tokenLabel: "管理员密钥 (STAFF_ADMIN_SECRET)",
      tokenPlaceholder: "请输入管理员密钥以执行写操作...",
      authRequiredError: "当前处于密钥保护模式（Token Protected），请输入有效的管理员密钥。",
      tabs: {
        ingest: "AI 录入",
        queue: "知识库",
        analytics: "统计",
        buildings: "建筑时间",
      },
      categories: {
        academic: "教务/选课",
        activity: "活动/社团",
        scholarship: "奖学金",
        transport: "校车/交通",
        campus: "校内服务",
        staff: "教职工事务",
        visitor: "访客指南",
        health: "医疗/校医院",
        shop: "周边商圈",
        tourism: "旅游/校外",
      },
      roles: [
        { id: "student", label: "学生" },
        { id: "staff", label: "教职工" },
        { id: "visitor", label: "访客" },
      ],
      ingest: {
        heading: "1. 上传公告文本或海报，由 AI 自动结构化入库",
        fillSampleBtn: "填入示例公告",
        textareaPlaceholder: "粘贴泰文或中文公告、奖学金通知、选课日程或活动新闻...",
        imageMaxSizeError: "图片文件大小不能超过 4 MB。",
        imageAttachedPrefix: "已附加图片：",
        uploadImageHint: "或上传公告照片 / 海报（不超过 4 MB）",
        emptyInputError: "请先输入公告文本或上传图片。",
        runBtn: "使用 Gemini AI 提取结构",
        runningBtn: "AI 正在解析公告结构...",
        elapsedHint: "已耗时",
        cancelBtn: "取消",
        cancelledMsg: "已取消 AI 公告解析。",
        timeoutError: "AI 解析超过 25 秒超时，请重试或压缩图片后再试。",
        extractFailError: "AI 提取信息失败。",
        connectFailError: "无法连接 AI 解析服务。",
        extractSuccess: "AI 已完成结构化提取，请核对下方内容后点击发布。",
        draftHeading: "AI 提取的知识草稿（发布前可编辑）",
        draftTitleLabel: "公告标题",
        zoneLabel: "所属区域 (Scale Scope)",
        zoneCampus: "梅州大学校内 (Pilot)",
        zoneExternal: "校外周边与清迈旅游",
        expiresLabel: "有效期截止 (TTL)",
        categoryLabel: "分类",
        rolesLabel: "适用角色",
        contentLabel: "供 AI 回答的摘要正文",
        keywordsLabel: "检索关键词（逗号分隔）",
        publishBtn: "确认发布至知识库",
        publishFailError: "发布公告失败。",
        publishConnectError: "保存文档至知识库失败。",
        publishSuccessPrefix: "已成功发布「",
        publishSuccessSuffix: "」至知识库，现在 AI 对话可立即回答相关问题。",
      },
      queue: {
        pendingHeading: "学生/社团待审核新闻",
        emptyPending: "暂无待审核的投稿。",
        submitterPrefix: "投稿人：",
        expiresPrefix: "有效期至",
        approveBtn: "审核通过并发布",
        rejectBtn: "驳回",
        reviewFailError: "更新审核状态失败。",
        approvedMsg: "已审核通过并加入 AI 知识库。",
        rejectedMsg: "已驳回该投稿。",
        kbHeading: "系统知识库列表",
        searchPlaceholder: "搜索标题或正文...",
        filterAll: "全部",
        filterVerified: "生效中",
        filterExpired: "已过期",
        statusExpired: "已过期",
        statusVerified: "已核实",
        enableBtn: "重新启用",
        expireBtn: "设为过期",
        statusFailError: "更新文档状态失败。",
        docDisabledMsg: "已停用该公告（AI 将不再引用）。",
        docEnabledMsg: "已重新启用该公告。",
      },
      analytics: {
        totalQueries: "累计提问",
        answeredRate: "知识库命中率",
        cacheHit: "缓存命中率",
        gapsHeading: "AI 暂未覆盖的提问（知识盲区）",
        emptyGaps: "暂无未解答提问记录。",
        rolePrefix: "角色：",
        fillGapBtn: "补充知识填补盲区",
        gapTemplatePrefix: "针对问题「",
        gapTemplateSuffix: "」的官方说明：[请在此填写地点、时间与办理步骤]",
        topHeading: "高频热门问题",
        emptyTop: "暂无提问历史。",
        countSuffix: "次",
      },
      buildings: {
        heading: "建筑开放时间与临时公告管理 (Time-Aware)",
        noticePrefix: "临时公告：",
        editBtn: "编辑",
        hoursLabel: "开放时间（例如 08:30-16:30 或 暂停开放）",
        phoneLabel: "联系电话",
        tempNoticeLabel: "临时公告（将立即同步至地图与 AI 对话）",
        tempNoticePlaceholder: "例如：毕业典礼彩排期间 13:00-16:00 暂停开放",
        saveBtn: "保存",
        cancelBtn: "取消",
        saveFailError: "保存建筑开放时间失败。",
        saveSuccessMsg: "已更新开放时间与临时公告（已同步至地图与 AI 对话）。",
      },
    },
    studentPortal: {
      backToHub: "返回后台中心",
      switchStaff: "切换教职工端",
      title: "学生个人后台 (Student Portal)",
      subtitle: "管理拍照翻译保存的截止事项、追踪毕业活动学时并提交社团公告。",
      loading: "正在加载学生数据...",
      loadError: "无法加载学生后台数据。",
      tabs: {
        tasks: "待办截止",
        activities: "毕业活动",
        submit: "社团投稿",
      },
      tasks: {
        formHeading: "新增待办事项或截止日期",
        titlePlaceholder: "事项名称，例如：提交第2学期助学贷款申请",
        wherePlaceholder: "办理地点（选填）",
        checklistPlaceholder: "准备材料（逗号分隔，例如：学生证复印件、申请表）",
        addBtn: "添加待办事项",
        emptyTitleError: "请填写待办事项名称。",
        addFailError: "添加事项失败。",
        addSuccess: "已保存待办截止事项。",
        deleteSuccess: "已删除该事项。",
        emptyList: "暂无已保存事项，可在拍照翻译页面识别通知后一键保存至此。",
        wherePrefix: "地点：",
        deadlinePrefix: "截止：",
        prepPrefix: "准备材料：",
        addCalendarBtn: "添加到 Google 日历",
        deleteAriaLabel: "删除事项",
      },
      activities: {
        progressHeading: "毕业必修活动完成进度",
        countLabel: "参与活动次数",
        countUnit: "次活动",
        hoursLabel: "累计活动学时",
        hoursUnit: "小时",
        formHeading: "记录已参与的活动",
        titlePlaceholder: "活动名称，例如：校园水库环保植树志愿活动",
        hoursPlaceholder: "小时",
        addBtn: "保存活动学时",
        emptyTitleError: "请填写活动名称。",
        addFailError: "记录活动失败。",
        addSuccess: "已记录活动学时。",
        hoursBadgeUnit: "小时",
        categories: [
          { value: "จิตอาสาและบำเพ็ญประโยชน์", label: "志愿服务与公益活动" },
          { value: "วิชาการและทักษะอาชีพ", label: "学术与职业技能" },
          { value: "กีฬาและนันทนาการ", label: "体育与文娱活动" },
          { value: "ศิลปวัฒนธรรมและสิ่งแวดล้อม", label: "艺术文化与环保" },
        ],
      },
      submit: {
        formHeading: "提交社团活动新闻供教职工审核",
        fillSampleBtn: "填入示例社团新闻",
        noticeInfoPrefix: "提交的新闻将进入 ",
        noticeInfoBold: "教职工待审核队列",
        noticeInfoSuffix: "，经核实通过后才会向全校 AI 问答开放。",
        titlePlaceholder: "新闻标题 / 活动名称",
        submitterPlaceholder: "社团名称或投稿学生姓名",
        contentPlaceholder: "活动详情、时间、地点、报名方式...",
        submitBtn: "提交至审核队列",
        emptyFieldsError: "请填写新闻标题和活动详情。",
        submitFailError: "提交新闻失败。",
        submitSuccess: "已提交至待审核队列！可切换至教职工端体验一键审核发布。",
        defaultSubmitter: "学生社团代表",
        categories: [
          { value: "activity", label: "社团/活动" },
          { value: "scholarship", label: "奖学金/资助" },
          { value: "academic", label: "学术通知" },
        ],
        listHeading: "已提交新闻审核状态",
        goApproveLink: "前往教职工端审核",
        byPrefix: "投稿人：",
        statusApproved: "已通过",
        statusRejected: "未通过",
        statusPending: "待审核",
      },
    },
  },
};

const SEEDED_ACTIVITY_CATEGORY_MAP: Record<string, Record<AppLanguage, string>> = {
  "ด้านพัฒนาบุคลิกภาพ": {
    th: "ด้านพัฒนาบุคลิกภาพ",
    en: "Personal & Character Development",
    zh: "个人素质与发展",
  },
  "ด้านวิชาการและทักษะอาชีพ": {
    th: "ด้านวิชาการและทักษะอาชีพ",
    en: "Academic & Career Skills",
    zh: "学术与职业技能",
  },
  "ด้านกิจกรรมเสริมหลักสูตร": {
    th: "ด้านกิจกรรมเสริมหลักสูตร",
    en: "Co-Curricular Activities",
    zh: "课外拓展活动",
  },
};

/**
 * Formats stored student activity category strings (including seeded categories) for the active language.
 */
export function formatActivityCategory(
  rawCategory: string,
  lang: AppLanguage = "th"
): string {
  const uiCopy = UI_COPY[lang] ?? UI_COPY.th;
  const fromDropdown = uiCopy.studentPortal.activities.categories.find(
    (c) => c.value === rawCategory
  );
  if (fromDropdown) return fromDropdown.label;
  const seeded = SEEDED_ACTIVITY_CATEGORY_MAP[rawCategory];
  if (seeded) return seeded[lang] ?? seeded.th;
  return rawCategory;
}
