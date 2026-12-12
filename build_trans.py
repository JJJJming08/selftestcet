# -*- coding: utf-8 -*-
"""六级/四级翻译例库构建脚本

输入：data/papers.js 里 18 套真题的 translation.paragraphs（中文原文）
输出：data/trans.js —— window.CET_TRANS

每篇结构：
  pid / label / level(6|4) / short / topic / cn（中文原文整段）
  sents[{cn,en}]  逐句对照（cn 去掉原卷的英文提示词，提示词移到 chunks）
  chunks[{cn,en}] 得分词块
  tips[]          句式 / 易错点提示
  words           译文字数（脚本统计）
  cjk             原文字数（脚本统计）

脚本会做一次硬校验：本篇 sents.cn 拼起来的汉字序列，必须与 papers.js 原文的
汉字序列完全一致（去掉原卷括注英文、空格、标点后比较）。不一致直接报错退出。
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- 题库原文
def load_sources():
    raw = open(os.path.join(ROOT, 'data', 'papers.js'), encoding='utf-8').read().strip()
    raw = raw[raw.find('['):raw.rfind(']') + 1]
    out = {}
    for p in json.loads(raw):
        t = p.get('translation') or {}
        paras = t.get('paragraphs') or []
        if paras:
            out[p['id']] = ' '.join(paras)
    return out


CJK = re.compile(r'[\u4e00-\u9fa5]')


def cjk_only(s):
    return ''.join(CJK.findall(s))


# ---------------------------------------------------------------- 例库内容
# sents: (中文原句, 参考译文)；中文按原卷句读切分，括注英文已移到 chunks
PAPERS = [
    dict(
        pid='2026-06-1', level=6, label='2026年6月 · 第1套', short='26年6月①',
        topic='科技如何改变中国人的看病方式',
        sents=[
            ('科技进步使中国的医疗事业得到快速发展。',
             "Advances in science and technology have brought rapid development to China's medical and health care."),
            ('近年来，远程医疗使优质医疗资源惠及更多患者。',
             'In recent years, telemedicine has enabled high-quality medical resources to benefit more patients.'),
            ('医学专家可以通过视频为偏远地区患者提供咨询，指导当地医生制定并实施治疗方案。',
             'Medical experts can offer consultations to patients in remote areas through video calls, and guide local doctors in making and carrying out treatment plans.'),
            ('人工智能辅助诊断系统帮助医生识别患者的早期症状，提高诊断准确率。',
             "AI-assisted diagnostic systems help doctors identify patients' early symptoms and improve diagnostic accuracy."),
            ('电子健康档案的普及让医生能够快速了解患者病史，避免重复检查。',
             "The widespread use of electronic health records enables doctors to learn about a patient's medical history quickly and avoid repeated examinations."),
            ('线上医疗咨询平台极大地方便了患者就诊。',
             'Online medical consultation platforms have made it far more convenient for patients to see a doctor.'),
            ('科技与医疗的深度融合更好地满足了人民的健康需求。',
             "The deep integration of technology and health care better meets people's health needs."),
        ],
        chunks=[
            ('科技进步', 'advances in science and technology'),
            ('医疗事业', 'medical and health care'),
            ('优质医疗资源', 'high-quality medical resources'),
            ('偏远地区', 'remote areas'),
            ('制定并实施治疗方案', 'make and carry out treatment plans'),
            ('早期症状', 'early symptoms'),
            ('诊断准确率', 'diagnostic accuracy'),
            ('电子健康档案', 'electronic health records'),
            ('重复检查', 'repeated examinations'),
            ('深度融合', 'deep integration'),
        ],
        tips=[
            '「使……得到快速发展」不要写成 make ... get development，用 bring rapid development to 或 lead to the rapid development of。',
            '「让医生能够……」用 enable / allow sb. to do，比 let 书面；enable 后接不定式，别漏 to。',
            'AI 首次出现可写 artificial intelligence (AI)-assisted diagnostic systems，后文再用 AI 即可。',
        ],
    ),
    dict(
        pid='2026-06-2', level=6, label='2026年6月 · 第2套', short='26年6月②',
        topic='电商把农产品直接卖进了城',
        sents=[
            ('电子商务的蓬勃发展正在深刻改变中国农村的面貌。',
             'The booming e-commerce is profoundly changing the face of rural China.'),
            ('随着互联网和物流网络快速向农村延伸，越来越多的农村居民通过电子商务平台将农产品直接销售给城市消费者。',
             'As the Internet and logistics networks rapidly extend into the countryside, more and more rural residents are selling agricultural products directly to urban consumers through e-commerce platforms.'),
            ('近年来，直播带货使城市消费者能够与卖家实时互动，已成为促进农村发展的一种新方式。',
             'In recent years, livestreaming commerce, which allows urban consumers to interact with sellers in real time, has become a new way of promoting rural development.'),
            ('电子商务打破了城乡之间的信息壁垒，拓宽了农产品销售渠道，帮助农村居民增收致富。',
             'E-commerce has broken down the information barriers between urban and rural areas, broadened sales channels for agricultural products and helped rural residents increase their incomes and become better off.'),
            ('数字经济与乡村振兴的深度融合，正在为中国农村发展注入前所未有的活力。',
             "The deep integration of the digital economy and rural revitalization is injecting unprecedented vitality into China's rural development."),
        ],
        chunks=[
            ('蓬勃发展', 'booming / vigorous development'),
            ('物流网络', 'logistics networks'),
            ('农产品', 'agricultural products / produce'),
            ('直播带货', 'livestreaming commerce'),
            ('实时互动', 'interact in real time'),
            ('信息壁垒', 'information barriers'),
            ('销售渠道', 'sales channels'),
            ('增收致富', 'increase incomes and become better off'),
            ('乡村振兴', 'rural revitalization'),
            ('注入活力', 'inject vitality into'),
        ],
        tips=[
            '「随着……延伸」用 As 引导时间状语从句，主句用现在进行时，最能体现「正在」。',
            '第二句三个动作（打破、拓宽、帮助）保持平行：has broken down ..., broadened ..., and helped ...。',
            '「直播带货」原卷给了 live-streaming commerce，直接沿用；说明它是什么时用 which 引导非限制性定语从句。',
        ],
    ),
    dict(
        pid='2026-06-3', level=6, label='2026年6月 · 第3套', short='26年6月③',
        topic='中国无人机：从出口第一到田间地头',
        sents=[
            ('近年来，中国无人机产业蓬勃发展，出口量跃升为全球第一。',
             "In recent years, China's drone industry has flourished, with its export volume rising to rank first in the world."),
            ('中国的无人机以出色的稳定性、高清拍摄能力和便捷的操作，受到全球消费者的喜爱，在民用领域得到广泛应用。',
             'Thanks to their outstanding stability, high-definition cameras and easy operation, Chinese drones are popular with consumers worldwide and have been widely used for civilian purposes.'),
            ('无人机已被国家纳入战略性新兴产业，逐步成为能满足多种场景需求的智能助手。',
             'Drones have been listed by the state as a strategic emerging industry and are gradually becoming smart assistants that can meet the needs of various scenarios.'),
            ('在农村，无人机可精准识别农作物病虫害，高效喷洒农药。',
             'In the countryside, they can accurately identify crop diseases and pests and spray pesticide efficiently.'),
            ('在城市，无人机可快速运送生鲜食品。',
             'In cities, they can deliver fresh food quickly.'),
            ('在不久的将来，无人机能够在更多领域实现其独特价值，为经济社会发展注入新动能。',
             'In the near future, drones will realize their unique value in more fields and inject new momentum into economic and social development.'),
        ],
        chunks=[
            ('无人机产业', 'the drone industry'),
            ('出口量', 'export volume'),
            ('跃升为全球第一', 'rise to rank first in the world'),
            ('稳定性', 'stability'),
            ('高清拍摄', 'high-definition photography / cameras'),
            ('民用领域', 'civilian fields / purposes'),
            ('战略性新兴产业', 'strategic emerging industry'),
            ('病虫害', 'crop diseases and pests'),
            ('喷洒农药', 'spray pesticide'),
            ('生鲜食品', 'fresh food'),
            ('新动能', 'new momentum'),
        ],
        tips=[
            '「以……受到喜爱」用 Thanks to / Owing to 引出原因，主句 be popular with 比 be loved by 更适合说明产品。',
            '第四、五句主语仍是 drones，用 they 避免重复；两句结构对称（In the countryside / In cities）。',
            '「为……注入」固定搭配 inject ... into ...；「注入新动能」inject new momentum into。',
        ],
    ),
    dict(
        pid='2025-12-1', level=6, label='2025年12月 · 第1套', short='25年12月①',
        topic='尊老：从美德到社会共识',
        sents=[
            ('尊老是中华民族的传统美德，深深植根于中国人的思想和行为中，是人们普遍遵守的行为规范和社会准则。',
             'Respecting the elderly is a traditional virtue of the Chinese nation. Deeply rooted in Chinese people\'s thinking and behaviour, it is a code of conduct and social norm that people generally observe.'),
            ('在当今的中国，这种美德得到广泛传承。',
             "In today's China, this virtue has been widely passed on."),
            ('社会各界积极营造敬老助老的社会氛围。',
             'All sectors of society are actively creating a social atmosphere in which the elderly are respected and helped.'),
            ('为老年人提供便利服务已成为社会共识，例如社区专门开设长者食堂，公共场所配置优先座位。',
             'Providing convenient services for the elderly has become a social consensus; communities, for example, have opened canteens specially for senior citizens, and priority seats are provided in public places.'),
            ('政府还出台了一系列政策，为老年人的权益提供有力保障。',
             'The government has also issued a series of policies that provide strong protection for the rights and interests of the elderly.'),
            ('尊老是社会和谐与发展的重要基石，有助于培育良好的社会氛围，推动整个社会文明进步。',
             'Respecting the elderly is an important cornerstone of social harmony and development, which helps foster a sound social atmosphere and advance the civilization of society as a whole.'),
        ],
        chunks=[
            ('传统美德', 'traditional virtue'),
            ('植根于', 'be rooted in / be embedded in'),
            ('行为规范', 'code of conduct'),
            ('社会准则', 'social norm'),
            ('传承', 'pass on / carry forward'),
            ('社会氛围', 'social atmosphere'),
            ('社会共识', 'social consensus'),
            ('长者食堂', 'canteens for senior citizens'),
            ('优先座位', 'priority seats'),
            ('权益', 'rights and interests'),
            ('基石', 'cornerstone'),
        ],
        tips=[
            '第一句三个分句：主句 + 过去分词状语（Deeply rooted in ...）+ 表语。分词状语前记得用逗号断开，避免一句三谓语。',
            '「敬老助老」不必逐字，in which the elderly are respected and helped 用定语从句展开最自然。',
            '「例如」后面有两个例子，用分号 + for example 引出，或另起一句 For example, ...，别用 such as 直接接完整句。',
        ],
    ),
    dict(
        pid='2025-12-2', level=6, label='2025年12月 · 第2套', short='25年12月②',
        topic='自强自立：从民族精神到 5G 与探月',
        sents=[
            ('中华民族崇尚自强自立的精神，这一精神深植于中国文化之中，是民族生存与发展的重要支撑。',
             "The Chinese nation values the spirit of self-reliance and self-improvement, a spirit deeply embedded in Chinese culture and an important support for the nation's survival and development."),
            ('改革开放以来，中国在自强自立的征程上，持续加大科研投入，在信息技术、人工智能、航天工程等领域不断取得新突破。',
             'Since the launch of reform and opening-up, China has, on its journey of self-reliance, continued to increase investment in scientific research and made constant new breakthroughs in fields such as information technology, artificial intelligence and space engineering.'),
            ('5G 网络覆盖全国，远程医疗发展迅速，电子支付的使用全球领先，嫦娥探月工程展现了航天领域引人注目的发展。',
             "5G networks now cover the whole country, telemedicine is developing rapidly, the use of electronic payment leads the world, and the Chang'e lunar exploration programme has demonstrated striking progress in the space field."),
            ('自强自主精神成为推动国家现代化进程的强大动力，激励着中国人民为实现民族复兴的中国梦不断奋进。',
             "This spirit of self-reliance has become a powerful driving force behind the country's modernization and inspires the Chinese people to keep striving for the Chinese Dream of national rejuvenation."),
        ],
        chunks=[
            ('自强自立', 'self-reliance and self-improvement'),
            ('深植于', 'be deeply embedded in'),
            ('重要支撑', 'important support'),
            ('改革开放', 'reform and opening-up'),
            ('科研投入', 'investment in scientific research'),
            ('取得新突破', 'make new breakthroughs'),
            ('电子支付', 'electronic payment'),
            ('探月工程', 'lunar exploration programme'),
            ('强大动力', 'powerful driving force'),
            ('民族复兴', 'national rejuvenation'),
        ],
        tips=[
            '「这一精神……」处理成同位语 a spirit deeply embedded in ...，比再写 This spirit is ... 更紧凑。',
            '第二句主干是 China has continued to ... and made ...，中间的「在自强自立的征程上」作插入状语，两侧用逗号夹住。',
            '四个并列短句罗列成就时，前三个用逗号、最后一个用 and 收束，避免满篇 and。',
        ],
    ),
    dict(
        pid='2025-12-3', level=6, label='2025年12月 · 第3套', short='25年12月③',
        topic='节俭：从「来之不易」到「光盘行动」',
        sents=[
            ('节俭是中华民族的传统美德。',
             'Frugality is a traditional virtue of the Chinese nation.'),
            ('在中国古代，生产力低下，先人们深知劳动成果来之不易，因而秉持节俭的理念。',
             'In ancient China, where productivity was low, people knew well that the fruits of labour were hard-won and therefore held to the idea of frugality.'),
            ('到了物质极大丰富的今天，中国人民依然坚持节俭的生活方式，体现了理性消费的生活理念和对劳动的尊重。',
             'Even today, when material goods are abundant, the Chinese people still stick to a frugal lifestyle, which reflects a rational approach to consumption and respect for labour.'),
            ('近年来，中国政府持续加强节约型社会的建设，倡导“光盘行动”，减少食物浪费，提倡简约低碳的生活方式，推进资源循环利用，反对过度消费。',
             'In recent years, the Chinese government has kept strengthening the building of a conservation-minded society. It advocates the "Clean Plate Campaign" to reduce food waste, encourages a simple, low-carbon lifestyle, promotes resource recycling and opposes excessive consumption.'),
            ('节约型社会的建设有力地推动了中国经济的高质量发展。',
             "Building a conservation-minded society has given strong impetus to the high-quality development of China's economy."),
        ],
        chunks=[
            ('节俭', 'frugality / thrift'),
            ('生产力', 'productivity'),
            ('来之不易', 'hard-won'),
            ('秉持……理念', 'hold to the idea of ...'),
            ('物质极大丰富', 'material goods are abundant'),
            ('理性消费', 'rational consumption'),
            ('节约型社会', 'conservation-minded society'),
            ('光盘行动', 'the "Clean Plate Campaign"'),
            ('低碳生活方式', 'low-carbon lifestyle'),
            ('资源循环利用', 'resource recycling'),
            ('过度消费', 'excessive consumption'),
            ('高质量发展', 'high-quality development'),
        ],
        tips=[
            '「到了……的今天」用 Even today, when ... 拆成时间状语，比直译 up to today with abundant material 清楚得多。',
            '第四句五个动作连排，先把「加强建设」独立成句，再用 It 领起后面四个动词，句子不会失控。',
            '「有力地推动」give strong impetus to / give a strong boost to，比 greatly push 地道。',
        ],
    ),
    dict(
        pid='2025-06-1', level=6, label='2025年6月 · 第1套', short='25年6月①',
        topic='天宫空间站：110 立方米里的 180 个项目',
        sents=[
            ('天宫空间站是中国首个太空实验室，拥有110多立方米使用空间，可驻留三名宇航员，在距地球表面400-450公里的轨道上运行。',
             "Tiangong Space Station is China's first space laboratory. With more than 110 cubic metres of usable space, it can accommodate three astronauts and orbits 400 to 450 kilometres above the Earth's surface."),
            ('天宫空间站已实施180多个科学研究与应用项目，涉及空间生命科学、太空医学、空间材料科学等领域。',
             'The station has carried out more than 180 scientific research and application projects, covering fields such as space life science, space medicine and space materials science.'),
            ('天宫空间站的研究成果在我国得到了广泛应用，产生了显著的经济效益。',
             'Its research results have been widely applied in China and have produced remarkable economic benefits.'),
            ('例如，太空育种创造的直接经济效益高达数千亿元。',
             'Space breeding, for instance, has generated direct economic benefits of up to hundreds of billions of yuan.'),
            ('这不仅标志中国在航天技术上取得了巨大进步，也表明中国为全球的太空研究和应用做出了重大贡献。',
             "This not only marks China's tremendous progress in space technology but also shows that China has made major contributions to global space research and application."),
        ],
        chunks=[
            ('太空实验室', 'space laboratory'),
            ('使用空间', 'usable space'),
            ('驻留', 'accommodate / stay'),
            ('轨道', 'orbit'),
            ('空间生命科学', 'space life science'),
            ('太空医学', 'space medicine'),
            ('空间材料科学', 'space materials science'),
            ('研究成果', 'research results'),
            ('显著的经济效益', 'remarkable economic benefits'),
            ('太空育种', 'space breeding'),
            ('航天技术', 'space technology'),
        ],
        tips=[
            '一句里四个信息点，最稳的切法是：首句定性（is China\'s first space laboratory），第二句用 With ... 开头带出容量与驻留，最后落在轨道。',
            '数字要写对：110 多立方米 → more than 110 cubic metres；400-450 公里 → 400 to 450 kilometres；数千亿元 → hundreds of billions of yuan。',
            '「不仅……也……」not only ... but also ...；not only 在句中时不倒装，放在句首才需要部分倒装。',
        ],
    ),
    dict(
        pid='2025-06-2', level=6, label='2025年6月 · 第2套', short='25年6月②',
        topic='粤港澳大湾区：世界级城市群怎么建',
        sents=[
            ('粤港澳大湾区具有得天独厚的地理位置，拥有完善的交通基础设施和丰富的产业资源。',
             'The Guangdong-Hong Kong-Macao Greater Bay Area enjoys a unique geographical location, with well-developed transport infrastructure and abundant industrial resources.'),
            ('大湾区是中国开放程度最高、经济活力最强的区域之一，在国家经济发展中具有重要的战略地位。',
             "As one of the most open and economically dynamic regions in China, the Greater Bay Area holds an important strategic position in the country's economic development."),
            ('大湾区不仅将建成充满活力的世界级城市群和具有全球影响力的国际科技创新中心，还将打造成适合工作、购物、旅游的优质生活圈。',
             'It will not only be built into a vibrant world-class city cluster and an international centre of science and technology innovation with global influence, but will also become a high-quality living circle ideal for working, shopping and travelling.'),
            ('随着改革开放的不断深入，大湾区的建设将进一步推动区域经济发展。',
             'With the deepening of reform and opening-up, the construction of the Greater Bay Area will further boost regional economic development.'),
            ('到2035年，大湾区将实现成为国际一流湾区的目标。',
             'By 2035, it will have achieved its goal of becoming a world-class bay area.'),
        ],
        chunks=[
            ('得天独厚', 'unique / favourable'),
            ('交通基础设施', 'transport infrastructure'),
            ('产业资源', 'industrial resources'),
            ('开放程度最高', 'most open'),
            ('经济活力', 'economic vitality / dynamic'),
            ('战略地位', 'strategic position'),
            ('世界级城市群', 'world-class city cluster'),
            ('国际科技创新中心', 'international centre of science and technology innovation'),
            ('优质生活圈', 'high-quality living circle'),
            ('国际一流湾区', 'world-class bay area'),
        ],
        tips=[
            '专有名词照抄原卷：Guangdong-Hong Kong-Macao Greater Bay Area，首现全称，之后用 the Greater Bay Area / it。',
            '「作为……之一」用 As one of the most ... regions 作状语前置，句子更紧凑。',
            '「到2035年，将实现」用 By 2035 + 将来完成时（will have achieved），时间点 + by 是典型搭配。',
        ],
    ),
    dict(
        pid='2025-06-3', level=6, label='2025年6月 · 第3套', short='25年6月③',
        topic='南水北调：4350 公里与 4 亿人',
        sents=[
            ('自古以来，中国的水资源北缺南丰，分布极不均衡。',
             "Since ancient times, China's water resources have been scarce in the north and abundant in the south, with an extremely uneven distribution."),
            ('为了有效解决北方严重缺水问题，中国政府实施了南水北调工程。',
             'To effectively solve the serious water shortage in the north, the Chinese government launched the South-to-North Water Diversion Project.'),
            ('这是一项跨区域配置水资源的宏大水利工程。',
             'This is a massive water conservancy project that allocates water resources across regions.'),
            ('历经数十年的规划与筹备，工程于2002年开工建设，分为东、中、西三条线路，总长4350公里，惠及人口将超过4亿。',
             'After decades of planning and preparation, the project began construction in 2002. It consists of three routes — east, middle and west — with a total length of 4,350 kilometres, and will benefit more than 400 million people.'),
            ('自2014年通水以来，工程向北方调水累计已超500亿立方米，为北方地区的人民提供了可靠的水资源，同时也极大地改善了这一地区的生态环境，促进了经济的可持续健康发展。',
             'Since water began flowing in 2014, the project has transferred more than 50 billion cubic metres of water to the north, providing reliable water resources for the people there, greatly improving the ecological environment of the region and promoting sustainable and sound economic development.'),
        ],
        chunks=[
            ('水资源', 'water resources'),
            ('分布极不均衡', 'extremely uneven distribution'),
            ('严重缺水', 'serious water shortage'),
            ('跨区域配置', 'allocate across regions'),
            ('水利工程', 'water conservancy project'),
            ('规划与筹备', 'planning and preparation'),
            ('线路', 'route'),
            ('总长', 'total length'),
            ('惠及人口', 'benefit a population of'),
            ('立方米', 'cubic metre'),
            ('生态环境', 'ecological environment'),
        ],
        tips=[
            '「北缺南丰」意译成 scarce in the north and abundant in the south，不要硬凑 north lacks south rich。',
            '数字换算要稳：4350 公里 → 4,350 kilometres；500 亿立方米 → 50 billion cubic metres；4 亿人 → 400 million people。',
            '最后一句三个结果（提供、改善、促进）用现在分词并列收尾，主句只保留 has transferred，句子重心就清楚了。',
        ],
    ),
    dict(
        pid='2024-12-1', level=6, label='2024年12月 · 第1套', short='24年12月①',
        topic='北斗：从技术难题到全球服务',
        sents=[
            ('北斗卫星导航系统的成功研制是中国自改革开放以来取得的一项重大科技成就。',
             'The successful development of the Beidou Satellite Navigation System is a major scientific and technological achievement China has made since reform and opening-up.'),
            ('研发人员经过不懈努力，攻克了一系列技术难题，北斗系统最终实现了全球覆盖和高精度定位，使中国成为世界上少数几个独立拥有全球卫星导航系统的国家之一。',
             'Through unremitting efforts, researchers overcame a series of technical difficulties. The Beidou system eventually achieved global coverage and high-precision positioning, making China one of the few countries in the world that independently own a global satellite navigation system.'),
            ('北斗系统已广泛应用于交通运输、灾害救援、天气预报、公共安全等诸多领域。',
             'Beidou has been widely used in many fields, including transportation, disaster relief, weather forecasting and public security.'),
            ('北斗系统现在已经在国际上得到广泛认可，开始为越来越多的国家和地区提供优质服务。',
             'The system is now widely recognized internationally and has begun to provide quality services to more and more countries and regions.'),
        ],
        chunks=[
            ('卫星导航系统', 'satellite navigation system'),
            ('成功研制', 'successful development'),
            ('重大科技成就', 'major scientific and technological achievement'),
            ('不懈努力', 'unremitting efforts'),
            ('攻克技术难题', 'overcome technical difficulties'),
            ('全球覆盖', 'global coverage'),
            ('高精度定位', 'high-precision positioning'),
            ('灾害救援', 'disaster relief'),
            ('公共安全', 'public security'),
            ('得到广泛认可', 'be widely recognized'),
        ],
        tips=[
            '「中国自改革开放以来取得的」作定语时用省略 that 的定语从句：a major achievement (that) China has made since ...。',
            '第二句很长，从「北斗系统最终……」处断开成两句；「使中国成为」用现在分词 making 表结果，不要再用 and made。',
            '「少数几个……之一」one of the few countries that ...，that 从句谓语用复数 own，与 countries 一致。',
        ],
    ),
    dict(
        pid='2024-12-2', level=6, label='2024年12月 · 第2套', short='24年12月②',
        topic='洋山港：看不见人的繁忙码头',
        sents=[
            ('洋山港是上海航运中心的重要组成部分，是中国第一个深水港，也是世界上规模最大的深水港之一。',
             "An important part of Shanghai's shipping centre, Yangshan Port is China's first deep-water port and one of the largest deep-water ports in the world."),
            ('经过近20年的发展，洋山港已实现高度自动化。',
             'After nearly 20 years of development, the port has become highly automated.'),
            ('数字技术和人工智能的使用大大减少了用工成本和碳排放。',
             'The use of digital technology and artificial intelligence has greatly reduced labour costs and carbon emissions.'),
            ('自主研发的码头管理系统可以在百公里之外对大型设备进行远程操控。',
             'A self-developed terminal management system can remotely control large equipment from more than 100 kilometres away.'),
            ('洋山港看上去一片繁忙，现场却见不到人工操作，而且能够24小时不间断运作。',
             'The port looks busy, yet no manual operation can be seen on site, and it can run around the clock.'),
            ('洋山港将不断发展，为把上海建成一个全球航运中心做出更大贡献。',
             'Yangshan Port will keep developing and make greater contributions to building Shanghai into a global shipping centre.'),
        ],
        chunks=[
            ('航运中心', 'shipping centre'),
            ('深水港', 'deep-water port'),
            ('高度自动化', 'highly automated'),
            ('用工成本', 'labour costs'),
            ('碳排放', 'carbon emissions'),
            ('自主研发的', 'self-developed'),
            ('码头管理系统', 'terminal management system'),
            ('远程操控', 'remotely control'),
            ('24小时不间断', 'run around the clock'),
            ('全球航运中心', 'global shipping centre'),
        ],
        tips=[
            '「是……的重要组成部分」可提到句首作同位语 An important part of ..., Yangshan Port is ...，一句容纳三层信息。',
            '「为把上海建成……做出贡献」contribute to / make contributions to 后接动名词：to building Shanghai into ...。',
            '「看上去……却……」looks busy, yet ... 用 yet 连接两个转折分句，比 but 更书面。',
        ],
    ),
    dict(
        pid='2024-12-3', level=6, label='2024年12月 · 第3套', short='24年12月③',
        topic='从神舟五号到中国空间站',
        sents=[
            ('遨游太空历来是中华民族的梦想。',
             'Travelling in space has long been a dream of the Chinese nation.'),
            ('2003年，神舟五号飞船发射成功，杨利伟成为第一个飞入太空的中国宇航员。',
             'In 2003, the Shenzhou-5 spacecraft was launched successfully, and Yang Liwei became the first Chinese astronaut to fly into space.'),
            ('2008年，神舟七号升空，翟志刚成为中国历史上首位进行太空行走的宇航员。',
             'In 2008, Shenzhou-7 was launched, and Zhai Zhigang became the first Chinese astronaut in history to walk in space.'),
            ('近年来，中国航天进入创新发展“快车道”，太空基础设施建设稳步推进，中国空间站于2022年全面建成。',
             "In recent years, China's space programme has entered the fast lane of innovation-driven development. Space infrastructure has been steadily advanced, and the China Space Station was completed in 2022."),
            ('中国航天事业的迅速发展在中华民族的历史上写下了辉煌一页，也为人类文明进步做出了巨大贡献。',
             "The rapid development of China's space cause has written a glorious page in the history of the Chinese nation and made a great contribution to the progress of human civilization."),
            ('未来，中国探索太空的脚步将迈得更稳、更远。',
             'In the future, China will take steadier and farther steps in its exploration of space.'),
        ],
        chunks=[
            ('遨游太空', 'travel in space'),
            ('飞船', 'spacecraft'),
            ('发射成功', 'be launched successfully'),
            ('太空行走', 'walk in space'),
            ('快车道', 'the fast lane'),
            ('太空基础设施', 'space infrastructure'),
            ('全面建成', 'be completed'),
            ('航天事业', 'space cause / space programme'),
            ('写下辉煌一页', 'write a glorious page'),
            ('迈得更稳、更远', 'take steadier and farther steps'),
        ],
        tips=[
            '年份开头用 In 2003, ... 作时间状语，注意逗号；「发射成功」用被动 was launched successfully 最稳。',
            '「第一个……的宇航员」the first ... to do，用不定式作定语，不要写成 the first astronaut who flew（也可以但更长）。',
            '「写下辉煌一页」write a glorious page in the history of ...，句式照搬即可，不必另找动词。',
        ],
    ),
    dict(
        pid='c4-2026-06-1', level=4, label='2026年6月 · 第1套（四级）', short='26年6月①',
        topic='一日为师，终身为父',
        sents=[
            ('中国有句老话：“一日为师，终身为父”。',
             'As an old Chinese saying goes, "A teacher for a day is a father for a lifetime."'),
            ('在中国人的观念里，老师不仅传授知识，更教给学生做人的道理。',
             'In the eyes of Chinese people, teachers not only impart knowledge but also teach students how to conduct themselves.'),
            ('在古代，学生初次见老师时要举行隆重的仪式，足见老师地位之高。',
             'In ancient times, students held a grand ceremony when they first met their teachers, which shows how high a position teachers enjoyed.'),
            ('为弘扬尊师的优良传统，中国从1985年开始将每年的9月10日定为教师节。',
             "To carry forward the fine tradition of respecting teachers, China has designated September 10 as Teachers' Day since 1985."),
            ('在这一天，学生以各种方式表达对老师的敬意。',
             'On that day, students express their respect for teachers in various ways.'),
            ('尊师是中华民族的传统美德，在当今社会得到了发扬光大。',
             "Respecting teachers is a traditional virtue of the Chinese nation and has been carried forward in today's society."),
        ],
        chunks=[
            ('老话', 'old saying'),
            ('传授知识', 'impart knowledge'),
            ('做人的道理', 'how to conduct oneself'),
            ('隆重的仪式', 'grand ceremony'),
            ('弘扬优良传统', 'carry forward the fine tradition'),
            ('定为教师节', "designate ... as Teachers' Day"),
            ('表达敬意', 'express respect for'),
            ('发扬光大', 'be carried forward'),
        ],
        tips=[
            '谚语不必逐字译，「一日为师，终身为父」译成 A teacher for a day is a father for a lifetime 就够；引语前用 As an old saying goes 起头。',
            '「足见」用 which 引导非限制性定语从句表结果：..., which shows how ...。',
            '「从1985年开始将……定为」用 has designated ... since 1985，现在完成时 + since 表示持续至今。',
        ],
    ),
    dict(
        pid='c4-2026-06-2', level=4, label='2026年6月 · 第2套（四级）', short='26年6月②',
        topic='座次与添酒：中国餐桌上的规矩',
        sents=[
            ('餐桌礼仪是中华传统文化的重要组成部分，蕴含着热情有礼的待客之道。',
             'Dining etiquette is an important part of traditional Chinese culture and embodies a warm and courteous way of receiving guests.'),
            ('为了招待客人，主人会根据客人的口味和喜好准备丰富精致的菜肴。',
             'To entertain guests, the host prepares rich and exquisite dishes according to their tastes and preferences.'),
            ('就餐座位的安排非常讲究，主人坐在正对大门的位置，在主人身边就座的是最重要的客人。',
             'Seating arrangements are given great attention: the host sits facing the door, and the most important guest is seated next to the host.'),
            ('进餐时，主人会不时地为客人添酒加菜。',
             "During the meal, the host keeps refilling the guests' glasses and plates."),
            ('这种独特的餐桌礼仪已延续了数千年，对促进和谐的人际交往起到了重要的作用。',
             'This unique dining etiquette has lasted for thousands of years and has played an important role in promoting harmonious interpersonal relations.'),
        ],
        chunks=[
            ('餐桌礼仪', 'dining etiquette'),
            ('待客之道', 'way of receiving guests'),
            ('丰富精致', 'rich and exquisite'),
            ('口味和喜好', 'tastes and preferences'),
            ('座位安排', 'seating arrangements'),
            ('正对大门', 'face the door'),
            ('添酒加菜', 'refill glasses and plates'),
            ('人际交往', 'interpersonal relations'),
        ],
        tips=[
            '「非常讲究」不宜直译成 very particular，用被动 are given great attention 或 people are very particular about ... 更顺。',
            '「在主人身边就座的是最重要的客人」是倒装，还原成 the most important guest sits next to the host 再译。',
            '「不时地」用 keeps doing（不断、时不时）比 again and again 更贴近原文语气。',
        ],
    ),
    dict(
        pid='c4-2026-06-3', level=4, label='2026年6月 · 第3套（四级）', short='26年6月③',
        topic='礼尚往来：礼物是关系的纽带',
        sents=[
            ('在中国传统文化中，亲朋好友之间互赠礼物是人际交往的一种重要礼节。',
             'In traditional Chinese culture, exchanging gifts between relatives and friends is an important courtesy in social interactions.'),
            ('赠送礼物不仅是物质的馈赠，更是情感的表达，是维系人际关系的重要纽带。',
             'Giving gifts is not merely a material present but an expression of feelings and an important bond that maintains interpersonal relationships.'),
            ('一份精心挑选、符合接受者喜好的礼物，往往能加深彼此的感情。',
             "A gift that is carefully chosen and suits the recipient's taste often deepens mutual affection."),
            ('中国人遵循“礼尚往来”的传统，接受礼物时会表达谢意，并适时回赠礼物，以增进彼此的融洽关系。',
             'Following the tradition of "mutually exchanging courtesies", Chinese people express their thanks when receiving a gift and give one in return at an appropriate time, so as to enhance mutual harmony.'),
        ],
        chunks=[
            ('亲朋好友', 'relatives and friends'),
            ('礼节', 'courtesy / etiquette'),
            ('物质的馈赠', 'material present'),
            ('情感的表达', 'expression of feelings'),
            ('纽带', 'bond'),
            ('精心挑选', 'carefully chosen'),
            ('接受者', 'recipient'),
            ('礼尚往来', 'mutually exchanging courtesies'),
            ('回赠礼物', 'give a gift in return'),
            ('融洽关系', 'harmonious relationship'),
        ],
        tips=[
            '「不仅是……更是……」not merely ... but ...；not only ... but also ... 也可以，但此处强调递进，用 merely 更贴切。',
            '中文长定语「一份精心挑选、符合接受者喜好的礼物」译成 A gift that is carefully chosen and suits ...，用定语从句拆开。',
            '「以增进」用 so as to / in order to 引出目的，放在句末最自然。',
        ],
    ),
    dict(
        pid='c4-2025-12-1', level=4, label='2025年12月 · 第1套（四级）', short='25年12月①',
        topic='5700 万家民营企业与 92.3%',
        sents=[
            ('近年来，中国政府高度重视民营经济的发展，出台了一系列政策支持民营企业。',
             'In recent years, the Chinese government has attached great importance to the development of the private economy and introduced a series of policies to support private enterprises.'),
            ('截至2025年3月底，全国民营企业数量超过5700万家，占企业总量的92.3%。',
             'By the end of March 2025, the number of private enterprises in China had exceeded 57 million, accounting for 92.3% of all enterprises.'),
            ('民营企业不仅数量稳步增长，质量和结构也在不断提升。',
             'Not only has the number of private enterprises grown steadily, but their quality and structure have also kept improving.'),
            ('民营企业的研发投入不断增加，在新一代信息技术、人工智能等领域发展迅速。',
             'Their investment in research and development has been increasing, and they are developing rapidly in fields such as next-generation information technology and artificial intelligence.'),
            ('民营企业核心竞争力的增强为中国经济的高质量发展提供了有力支撑。',
             "The strengthened core competitiveness of private enterprises has provided strong support for the high-quality development of China's economy."),
        ],
        chunks=[
            ('民营经济', 'private economy'),
            ('民营企业', 'private enterprises'),
            ('出台政策', 'introduce policies'),
            ('截至', 'by the end of / as of'),
            ('占……比例', 'account for'),
            ('稳步增长', 'grow steadily'),
            ('研发投入', 'investment in research and development'),
            ('新一代信息技术', 'next-generation information technology'),
            ('核心竞争力', 'core competitiveness'),
            ('有力支撑', 'strong support'),
        ],
        tips=[
            '「高度重视」attach great importance to，to 是介词，后面接名词或动名词。',
            '「截至……，已超过」用 By the end of March 2025 + 过去完成时 had exceeded；「占92.3%」用现在分词 accounting for 附带说明。',
            '「不仅……也……」放句首需部分倒装：Not only has the number ... grown, but ... have also ...，这是四级翻译里的加分句式。',
        ],
    ),
    dict(
        pid='c4-2025-12-2', level=4, label='2025年12月 · 第2套（四级）', short='25年12月②',
        topic='城市漫步：不赶景点，只走街巷',
        sents=[
            ('近年来，“城市漫步”在中国的年轻人中悄然兴起，已成为一种旅游新潮流。',
             'In recent years, "city walk" has quietly gained popularity among young people in China and has grown into a new travel trend.'),
            ('与传统旅游不同，城市漫步不追求在短时间内游览尽可能多的景点。',
             'Unlike traditional tourism, city walk does not aim to visit as many attractions as possible in a short time.'),
            ('而是随意行走或按照主题路线漫步在城市的大街小巷。',
             'Instead, walkers stroll at will or follow themed routes through the streets and alleys of a city.'),
            ('漫步者品尝地道小吃，欣赏特色建筑，了解当地生活方式。',
             'They taste authentic snacks, admire distinctive buildings and learn about local ways of life.'),
            ('他们还用相机或手机记录城市的风景和人物。',
             "They also record the city's scenery and people with cameras or mobile phones."),
            ('这种旅游方式能让城市漫步者更深入了解城市的历史与文化。',
             "This way of travelling enables city walkers to gain a deeper understanding of a city's history and culture."),
        ],
        chunks=[
            ('悄然兴起', 'quietly emerge / gain popularity'),
            ('旅游新潮流', 'a new travel trend'),
            ('不追求', 'not aim to'),
            ('景点', 'attractions'),
            ('随意行走', 'stroll at will'),
            ('主题路线', 'themed routes'),
            ('大街小巷', 'streets and alleys'),
            ('地道小吃', 'authentic snacks'),
            ('特色建筑', 'distinctive buildings'),
        ],
        tips=[
            '原卷把「而是……」另起一句，英译用 Instead 单独起句衔接，比硬塞进上一句清楚。',
            '「不追求游览尽可能多」not aim to visit as many ... as possible，as ... as possible 结构别写反。',
            '「能让……更深入了解」enable sb. to gain a deeper understanding of ...，是四级翻译高频句式。',
        ],
    ),
    dict(
        pid='c4-2025-12-3', level=4, label='2025年12月 · 第3套（四级）', short='25年12月③',
        topic='绿水青山怎样变成经济效益',
        sents=[
            ('中国政府十分重视绿色经济的发展。',
             'The Chinese government attaches great importance to the development of a green economy.'),
            ('通过加强森林资源保护、加大污染治理力度等一系列措施，许多地区的生态环境得到了显著改善。',
             'Through a series of measures such as strengthening the protection of forest resources and intensifying pollution control, the ecological environment in many areas has been significantly improved.'),
            ('绿水青山促进了当地的旅游、健康等产业的发展，创造了可观的经济效益。',
             'Lucid waters and lush mountains have boosted local tourism, health and other industries and created considerable economic benefits.'),
            ('如今，生态环境与人类社会和谐共存的观念在中国已深入人心。',
             "Today, the idea of harmonious coexistence between the ecological environment and human society is deeply rooted in people's minds in China."),
            ('绿色经济的推进不仅能为中国可持续发展做出贡献，也为全球环境保护提供了宝贵经验。',
             "Advancing the green economy not only contributes to China's sustainable development but also provides valuable experience for global environmental protection."),
        ],
        chunks=[
            ('绿色经济', 'green economy'),
            ('森林资源保护', 'protection of forest resources'),
            ('污染治理', 'pollution control'),
            ('显著改善', 'be significantly improved'),
            ('绿水青山', 'lucid waters and lush mountains'),
            ('可观的经济效益', 'considerable economic benefits'),
            ('和谐共存', 'harmonious coexistence'),
            ('深入人心', "be deeply rooted in people's minds"),
            ('可持续发展', 'sustainable development'),
            ('宝贵经验', 'valuable experience'),
        ],
        tips=[
            '「通过……一系列措施」Through a series of measures such as + 动名词，such as 后接名词性成分，不能接完整句。',
            '「绿水青山」原卷给了 lucid waters and lush mountains，照用；它作主语时谓语用复数 have boosted。',
            '「深入人心」可写 be deeply rooted in people\'s minds 或 has gained wide public acceptance。',
        ],
    ),
]


# ---------------------------------------------------------------- 生成
def word_count(s):
    return len(re.findall(r"[A-Za-z][A-Za-z'\-]*", s))


def build():
    src = load_sources()
    items = []
    problems = []

    for p in PAPERS:
        pid = p['pid']
        sents = [dict(cn=c.strip(), en=e.strip()) for c, e in p['sents']]
        cn_full = ''.join(s['cn'] for s in sents)
        original = src.get(pid)
        if not original:
            problems.append('%s: papers.js 里找不到这套翻译原文' % pid)
            continue
        if cjk_only(cn_full) != cjk_only(original):
            a, b = cjk_only(cn_full), cjk_only(original)
            i = next((k for k in range(min(len(a), len(b))) if a[k] != b[k]), min(len(a), len(b)))
            problems.append('%s: 中文与原卷不一致，首个分歧在第 %d 字附近\n  我的：%s\n  原卷：%s'
                            % (pid, i, a[max(0, i - 12):i + 12], b[max(0, i - 12):i + 12]))
            continue

        en_all = ' '.join(s['en'] for s in sents)
        if CJK.search(en_all):
            problems.append('%s: 译文里混进了中文' % pid)

        items.append(dict(
            pid=pid,
            level=p['level'],
            label=p['label'],
            short=p['short'],
            topic=p['topic'],
            cn=cn_full,
            sents=sents,
            chunks=[dict(cn=c, en=e) for c, e in p['chunks']],
            tips=p['tips'],
            words=word_count(en_all),
            cjk=len(cjk_only(cn_full)),
        ))

    if problems:
        print('\n'.join(problems))
        sys.exit(1)

    body = json.dumps(items, ensure_ascii=False, indent=2)
    out = ('/* 四六级翻译例库：18 套真题原文 + 逐句参考译文 + 词块 + 句式提示\n'
           ' * 由 build_trans.py 生成，中文原文与 data/papers.js 做汉字序列校验，勿手改。\n'
           ' * 字段：pid / level(6|4) / label / short / topic / cn / sents[{cn,en}] / chunks[{cn,en}] / tips[] / words / cjk\n'
           ' */\n'
           'window.CET_TRANS = ' + body + ';\n')
    path = os.path.join(ROOT, 'data', 'trans.js')
    open(path, 'w', encoding='utf-8', newline='\n').write(out)

    n6 = sum(1 for i in items if i['level'] == 6)
    n4 = len(items) - n6
    tot_s = sum(len(i['sents']) for i in items)
    tot_w = sum(i['words'] for i in items)
    print('OK  %d 篇（六级 %d / 四级 %d）· %d 句 · 译文共 %d 词 · %d 字节'
          % (len(items), n6, n4, tot_s, tot_w, len(out.encode('utf-8'))))


if __name__ == '__main__':
    build()
