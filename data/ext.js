/* 跨考试拓展：考研英语一 / 二、雅思、托福的核心方法、词表与自测项
 * 由 build_ext.py 生成，内容来自 docs/跨考试扩展内容包.md，勿手改。
 * 字段：exams[{id,name,full}] / modules[{id,name}] /
 *       blocks[{id,module,exams[],title,scenario,intro[],quote?,sections[],tips[]}]
 * sections.kind：rows(可 hide 列) / pairs / groups / samples / steps / points
 */
window.CET_EXT = {
  "exams": [
    {
      "id": "kaoyan1",
      "name": "考研一",
      "full": "考研英语一"
    },
    {
      "id": "kaoyan2",
      "name": "考研二",
      "full": "考研英语二"
    },
    {
      "id": "ielts-a",
      "name": "雅思A",
      "full": "雅思学术类"
    },
    {
      "id": "ielts-g",
      "name": "雅思G",
      "full": "雅思培训类"
    },
    {
      "id": "toefl",
      "name": "托福",
      "full": "托福 iBT（2026 新版）"
    }
  ],
  "modules": [
    {
      "id": "vocab",
      "name": "词汇"
    },
    {
      "id": "reading",
      "name": "阅读"
    },
    {
      "id": "writing",
      "name": "写作"
    },
    {
      "id": "translation",
      "name": "翻译"
    },
    {
      "id": "listening",
      "name": "听力"
    },
    {
      "id": "speaking",
      "name": "口语"
    }
  ],
  "blocks": [
    {
      "id": "V1",
      "module": "vocab",
      "exams": [
        "kaoyan1",
        "kaoyan2"
      ],
      "title": "熟词僻义：别加生词量，先补「第二义」",
      "scenario": "句子里每个单词都认识却读不懂；阅读词义题；完形四个选项都「见过」",
      "intro": [
        "为什么单列：现有 494 词拼写练的是「会认会拼」，考研英语考的是常见词的第二、第三义。`address` 不只是「地址」，阅读里常作动词「处理、探讨」；`novel` 作形容词是「新颖的」；`school` 可作「学派」；`minute` 作形容词读 /maɪˈnjuːt/，是「微小的」。这些词没有一个陌生，但放进 60 词的句子里，足以让整句意思读反。",
        "怎么练：先读原句、不看译文，把「读不通的那个词」圈出来，回查它在这句里的词性和义项，连同搭配一起记——记 `weather v. 经受住（weather the crisis）`，不要只记 `weather 天气`。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "常考词示例",
          "cols": [
            "词",
            "常见义",
            "僻义",
            "搭配 / 例"
          ],
          "rows": [
            [
              "address",
              "n. 地址",
              "v. 处理，探讨",
              "address the issue"
            ],
            [
              "novel",
              "n. 小说",
              "adj. 新颖的",
              "a novel approach"
            ],
            [
              "school",
              "n. 学校",
              "n. 学派",
              "the school of economics"
            ],
            [
              "check",
              "v. 检查",
              "v. 抑制，遏制",
              "check the spread of disease"
            ],
            [
              "weather",
              "n. 天气",
              "v. 经受住，渡过",
              "weather the crisis"
            ],
            [
              "minute",
              "n. 分钟",
              "adj. 微小的",
              "a minute difference"
            ],
            [
              "last",
              "adj. 最后的",
              "v. 持续",
              "The effect lasts for years."
            ],
            [
              "matter",
              "n. 事情",
              "v. 要紧",
              "It matters little whether ..."
            ],
            [
              "claim",
              "v. 声称",
              "v. 夺去（生命）；索赔",
              "The quake claimed 20 lives."
            ],
            [
              "appreciate",
              "v. 感激",
              "v. 意识到；领会",
              "I appreciate the difficulty."
            ],
            [
              "tell",
              "v. 告诉",
              "v. 分辨",
              "tell right from wrong"
            ],
            [
              "practice",
              "n. 练习",
              "n. 惯例，做法",
              "common practice"
            ],
            [
              "compromise",
              "v. 妥协",
              "v. 危及，损害",
              "compromise safety"
            ],
            [
              "ground",
              "n. 地面",
              "n. 理由",
              "on the grounds that ..."
            ],
            [
              "subject",
              "n. 学科",
              "adj. 易受……影响",
              "be subject to change"
            ]
          ],
          "hide": [
            2,
            3
          ]
        }
      ],
      "tips": [
        "遮住「僻义」和「搭配」两列，只看词和常见义，先说出它的僻义再点开核对。",
        "这些词在四级、六级里也偶有出现，但考研阅读出现的频率最高。"
      ]
    },
    {
      "id": "V2",
      "module": "vocab",
      "exams": [
        "ielts-a",
        "ielts-g",
        "toefl",
        "kaoyan1",
        "kaoyan2"
      ],
      "title": "同义替换：阅读听力的通用货币",
      "scenario": "题干 / 选项与原文「找不到同一个词」；听力里答案往往不说原文词；考研细节题定位后对不上",
      "intro": [
        "考什么：同义替换有三种——同义词（important → crucial）、上下位词（fruit → apple）、解释性改写（cut down on sugar → reduce the intake of sweet food）。雅思阅读的 TFNG 与匹配题、托福的「选回应」、考研细节题，本质都是在考这一件事。",
        "怎么练：每做完一篇，把「原文词 ↔ 题干 / 选项词」抄成对，一篇攒 5 对；错题本里每道错题加一栏「同义对」，复习时先看对再看题。"
      ],
      "sections": [
        {
          "kind": "pairs",
          "head": "高频对照（示例）",
          "q": "常见词",
          "a": "替换",
          "rows": [
            [
              "people",
              "individuals / residents"
            ],
            [
              "important",
              "significant / vital"
            ],
            [
              "change",
              "alter / shift"
            ],
            [
              "increase",
              "rise / grow / surge"
            ],
            [
              "difficult",
              "challenging"
            ],
            [
              "old",
              "ancient / aged"
            ],
            [
              "show",
              "demonstrate / illustrate"
            ],
            [
              "cause",
              "lead to / trigger"
            ],
            [
              "problem",
              "issue / dilemma"
            ],
            [
              "advantage",
              "benefit / merit"
            ],
            [
              "but",
              "however / yet"
            ],
            [
              "so",
              "therefore / consequently"
            ],
            [
              "need",
              "require"
            ],
            [
              "help",
              "assist"
            ],
            [
              "book (v.)",
              "reserve"
            ]
          ]
        }
      ],
      "tips": [
        "遮住右列，看左列先说出两到三个替换词，再点开对照。",
        "同一组替换在写作里反过来用：作文通篇 important / good / think 时，从这里挑词换掉。"
      ]
    },
    {
      "id": "V3",
      "module": "vocab",
      "exams": [
        "toefl",
        "ielts-a",
        "kaoyan1",
        "kaoyan2"
      ],
      "title": "学科词与学术动词：学术场景的「底层词汇」",
      "scenario": "托福听力一进学术讲座就掉线；考研阅读来自学术期刊读得慢；雅思阅读长篇学术文",
      "intro": [
        "按学科记，不按字母记：讲座和学术文的词是按话题成串出现的，按学科记 20–30 个一组，比背字母表 A–Z 有效。"
      ],
      "sections": [
        {
          "kind": "points",
          "head": "怎么用",
          "items": [
            "每个词只记「中文 + 一个搭配」，不抄整句。",
            "遇到学科词先猜词性、再猜褒贬，不影响主旨就跳过去。"
          ]
        },
        {
          "kind": "groups",
          "head": "常见六组学科词",
          "groups": [
            {
              "name": "生物",
              "words": [
                "photosynthesis",
                "habitat",
                "migrate",
                "adaptation",
                "species"
              ]
            },
            {
              "name": "地质",
              "words": [
                "erosion",
                "sediment",
                "magma",
                "fossil",
                "tectonic"
              ]
            },
            {
              "name": "天文",
              "words": [
                "galaxy",
                "orbit",
                "asteroid",
                "gravity",
                "telescope"
              ]
            },
            {
              "name": "艺术史",
              "words": [
                "renaissance",
                "fresco",
                "patron",
                "canvas",
                "sculpture"
              ]
            },
            {
              "name": "心理",
              "words": [
                "cognitive",
                "stimulus",
                "memory",
                "behaviour"
              ]
            },
            {
              "name": "经济",
              "words": [
                "inflation",
                "revenue",
                "incentive",
                "supply and demand"
              ]
            }
          ]
        },
        {
          "kind": "pairs",
          "head": "学术动词单列",
          "q": "英文",
          "a": "中文 / 用法",
          "rows": [
            [
              "attribute A to B",
              "把 A 归因于 B"
            ],
            [
              "account for",
              "解释；占……比例"
            ],
            [
              "corroborate",
              "证实"
            ],
            [
              "refute",
              "反驳"
            ],
            [
              "underscore",
              "强调"
            ],
            [
              "derive from",
              "源自"
            ],
            [
              "give rise to",
              "引起"
            ],
            [
              "shed light on",
              "阐明"
            ],
            [
              "be susceptible to",
              "易受……影响"
            ]
          ]
        }
      ],
      "tips": [
        "这些词在考研翻译里是采分点，在托福讲座里是出题点。",
        "学术动词遮住右列，看英文先自己说中文，再点开。"
      ]
    },
    {
      "id": "V4",
      "module": "vocab",
      "exams": [
        "ielts-a",
        "kaoyan2",
        "kaoyan1"
      ],
      "title": "趋势与数据词：图表类写作的零件",
      "scenario": "图表题 20 分钟里「词穷」；描述上升下降只会 increase / decrease",
      "intro": [
        "描述数据先定方向，再定幅度：先判断是升是降，从方向词里挑一个动词，再从副词里配一个，不要通篇 increase。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "方向词",
          "cols": [
            "方向",
            "可用词"
          ],
          "rows": [
            [
              "上升",
              "rise / increase / grow / climb / surge / soar"
            ],
            [
              "下降",
              "fall / decline / drop / plummet"
            ],
            [
              "持平",
              "level off / plateau / remain stable / stay flat"
            ],
            [
              "波动",
              "fluctuate（between A and B）"
            ],
            [
              "极值",
              "peak at / reach a high of / bottom out at"
            ],
            [
              "占比",
              "account for / make up / constitute"
            ],
            [
              "倍数",
              "double / triple / a threefold increase"
            ]
          ],
          "hide": [
            1
          ]
        },
        {
          "kind": "rows",
          "head": "幅度副词按档挑一个",
          "cols": [
            "档",
            "副词"
          ],
          "rows": [
            [
              "微",
              "slightly / marginally"
            ],
            [
              "稳",
              "steadily / gradually"
            ],
            [
              "显",
              "significantly / considerably"
            ],
            [
              "剧",
              "sharply / dramatically"
            ]
          ],
          "hide": [
            1
          ]
        }
      ],
      "tips": [
        "两个考试别混用：雅思 A 类 Task 1 只描述不解释，不写「这是因为……」；考研英语二图表作文第三段要分析原因、给建议。同一张图，雅思写到 Overview + 两组数据就够，考研还要多写一段原因。",
        "遮住右列，先自己说一个词，再点开对照；和写作模块 W2 图表作文配合用。"
      ]
    },
    {
      "id": "V5",
      "module": "vocab",
      "exams": [
        "ielts-a",
        "ielts-g",
        "toefl"
      ],
      "title": "易拼错、单复数与大小写：听力和填空的「隐形扣分」",
      "scenario": "答案听出来了但拼错；雅思听力写对词却丢分；托福补全单词只看拼写",
      "intro": [
        "这些词不考生僻义，考的是写对：听力填词、托福 Complete the Words 都按拼写给分，错一个字母就是零分。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "听写易错词",
          "cols": [
            "单词",
            "易错点"
          ],
          "rows": [
            [
              "accommodation",
              "双 c、双 m"
            ],
            [
              "necessary",
              "一个 c、两个 s"
            ],
            [
              "environment",
              "中间的 n 别丢"
            ],
            [
              "government",
              "中间的 n 别丢"
            ],
            [
              "receive",
              "ei 顺序，不是 ie"
            ],
            [
              "separate",
              "中间是 a（sep-a-rate）"
            ],
            [
              "definitely",
              "不是 definately"
            ],
            [
              "questionnaire",
              "双 n，-aire 结尾"
            ],
            [
              "schedule",
              "sch 开头，不是 shedule"
            ],
            [
              "temperature",
              "中间有 e（tem-pe-ra-ture）"
            ],
            [
              "restaurant",
              "-aurant，不是 -arant"
            ],
            [
              "recommend",
              "双 m、单 c"
            ],
            [
              "opportunity",
              "双 p"
            ],
            [
              "February",
              "第一个 r 别丢"
            ]
          ]
        },
        {
          "kind": "points",
          "head": "三个细节",
          "items": [
            "单复数：题干或录音给了 two，答案就别写单数；名词前没有冠词时尤其要检查。",
            "大小写：专有名词、星期、月份、地名首字母大写。",
            "字数限制：雅思题面写 ONE WORD ONLY 就只写一个词，写两个直接零分。"
          ]
        },
        {
          "kind": "points",
          "head": "英式 / 美式拼写",
          "items": [
            "centre / center、programme / program、colour / color 均可，但同一篇作文里要统一，别一半英式一半美式。"
          ]
        }
      ],
      "tips": [
        "这 14 个词和单词拼写页的 494 词词库并列，不混入原词库；拼写页练「会认会拼」，这里只补听写高频错点。",
        "雅思听力答案直接敲进电脑，听力结束后只有约 2 分钟检查，拼写错、单复数错都不给分。"
      ]
    },
    {
      "id": "R1",
      "module": "reading",
      "exams": [
        "kaoyan1",
        "kaoyan2",
        "toefl",
        "ielts-a"
      ],
      "title": "长难句五步：先拆主干，再回填",
      "scenario": "一句话读三遍还不知道谁在做什么；翻译划线句无从下手",
      "intro": [
        "长难句不是词汇问题，是结构问题。按五步走，每步只做一件事，先找主干再挂修饰。"
      ],
      "quote": "The idea // that institutions, however well designed, can remain immune to the very inequalities they were created to address // is one that few scholars now take seriously.",
      "sections": [
        {
          "kind": "steps",
          "head": "五步",
          "items": [
            "数谓语动词，找主干（一个分句只有一个谓语，从句和非谓语不算）。",
            "圈连接词（that / which / when / although / because）。",
            "去修饰（介词短语、分词、插入语先括号化）。",
            "按意群切分。",
            "回填成中文语序（定语长就拆句，别硬塞「的」）。"
          ]
        },
        {
          "kind": "rows",
          "head": "示例拆解",
          "cols": [
            "层次",
            "内容"
          ],
          "rows": [
            [
              "主干",
              "The idea ... is one ...（观点是……的一种）"
            ],
            [
              "修饰",
              "that institutions ... can remain immune to ... 是 idea 的同位语从句；they were created to address 是修饰 inequalities 的定语从句；however well designed 是插入让步"
            ],
            [
              "回填",
              "无论制度设计得多完善，它都无法免受自身本要解决的那些不平等的影响——如今已少有学者还当真看待这种观点。"
            ]
          ],
          "hide": [
            1
          ]
        }
      ],
      "tips": [
        "怎么练：每天 3 句，每句先画主干再看译文；考研一翻译题每句限时 3–4 分钟，写完对照参考译文只改「结构错」和「词义错」两类。",
        "遮住右列，先自己划主干并说出中文，再逐行点开核对。"
      ]
    },
    {
      "id": "R2",
      "module": "reading",
      "exams": [
        "kaoyan1",
        "kaoyan2",
        "toefl",
        "ielts-a"
      ],
      "title": "干扰项七类：把错项当题型来认",
      "scenario": "两个选项纠结，最后选了错的那个；复盘时说不清为什么错",
      "intro": [
        "错项不是随机写的，出题人反复用这七种手法。复盘时给每个错项贴一个类型，比抄一遍解析有用。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "七类干扰项",
          "cols": [
            "干扰类型",
            "识别特征"
          ],
          "rows": [
            [
              "无中生有",
              "选项信息原文根本没提，或只在常识里成立"
            ],
            [
              "偷换概念",
              "把 A 的性质安到 B 身上，或把「可能」改成「必然」"
            ],
            [
              "扩大 / 缩小范围",
              "some → all，may → will，a study → all studies"
            ],
            [
              "过度推断",
              "原文只说相关，选项写成因果"
            ],
            [
              "答非所问",
              "内容正确，但不回答题干的问题"
            ],
            [
              "张冠李戴",
              "把作者引用的他人观点当成作者观点"
            ],
            [
              "反向 / 绝对化",
              "与原文相反；出现 only / never / must 等绝对词要回查"
            ]
          ],
          "hide": [
            1
          ]
        }
      ],
      "tips": [
        "正确项长什么样：多是同义改写、概括上位、留有余地（may / often / tend to）。先回原文找到出处，再选，别凭记忆。",
        "和现有错题本配合：错题本每条解析加一个「干扰类型」标签，复习时一眼看出自己总栽在哪一类。",
        "遮住右列，看类型名先说出识别特征，再点开核对。"
      ]
    },
    {
      "id": "R3",
      "module": "reading",
      "exams": [
        "kaoyan1",
        "kaoyan2"
      ],
      "title": "考研新题型：英语一三种、英语二两种",
      "scenario": "阅读正确率还行，新题型总丢一半；段落排序没头绪",
      "intro": [
        "新题型考的是段落之间的逻辑，不是翻译。每种形式都有固定的入手点。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "五种形式（10 分）",
          "cols": [
            "形式（适用）",
            "入手做法"
          ],
          "rows": [
            [
              "七选五（英语一）",
              "先读空格前后句，找指代（this / these / such / they）、逻辑词（however / therefore / for example）、词汇复现；选项里的代词必须在空前文找得到指代对象。"
            ],
            [
              "排序（英语一）",
              "先找首段——总起、无指代、无 however；再用时间、因果、代词链串；每接一段都回头读一遍，确认衔接通顺再继续。"
            ],
            [
              "小标题（英语一、英语二）",
              "看每段首句 + 末句，选标题看「覆盖全段」而不是「文中出现过这个词」；范围过大、过小或只覆盖例子的选项排除。"
            ],
            [
              "多项对应（英语二）",
              "人名、机构名回文定位，找同义改写；注意一人多个观点，别只看第一次出现。"
            ]
          ],
          "hide": [
            1
          ]
        }
      ],
      "tips": [
        "共用原则：先确定空格 / 段落和前后的逻辑关系（转折、举例、因果、总分），再看选项的关键词是否复现。",
        "遮住右列，看题型名先说出入手步骤，再点开对照。"
      ]
    },
    {
      "id": "R4",
      "module": "reading",
      "exams": [
        "ielts-a",
        "ielts-g"
      ],
      "title": "雅思阅读：题型多，节奏比难度更要命",
      "scenario": "60 分钟 40 题做不完；TFNG 总是想多；Heading 题耗太久",
      "intro": [
        "3 篇 40 题 60 分钟，真正的敌人是时间。先保做题节奏，再谈正确率。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "四条规则",
          "cols": [
            "场景",
            "做法"
          ],
          "rows": [
            [
              "节奏",
              "3 篇 40 题 60 分钟，平均 18 分钟 / 篇；单篇卡超 20 分钟就先标记跳过。题目难度不一定按篇递增，但第一篇通常最省时。"
            ],
            [
              "读题顺序",
              "先圈题干里不可替换的词（人名、年份、数字、专有名词），再回文找同义替换；多数细节题按文章顺序出，Heading / 匹配题除外。"
            ],
            [
              "TFNG 判法",
              "FALSE = 与原文直接矛盾；NOT GIVEN = 原文没提或无法判断，不能靠常识补；YNNG 考的是作者观点而非事实。找不到明确矛盾就是 NOT GIVEN，不要脑补。"
            ],
            [
              "字数限制",
              "题目写 ONE WORD ONLY / NO MORE THAN TWO WORDS，超出直接零分；答案通常是原文原词或同义改写，先保证词形对。"
            ]
          ]
        }
      ],
      "tips": [
        "A 类三篇偏学术，G 类偏生活 / 职场文本，题型一样；A / G 阅读分别命题，别拿 A 类题的答案去对 G 类。",
        "TFNG 与 YNNG 的区别：前者判断事实是否与原文一致，后者判断是否与作者观点一致。"
      ]
    },
    {
      "id": "R5",
      "module": "reading",
      "exams": [
        "toefl"
      ],
      "title": "托福阅读 2026：自适应下的三个任务",
      "scenario": "旧版 3 篇长文的老经验不够用；不知道什么是 Complete the Words",
      "intro": [
        "2026-01-21 起托福改版，阅读从「3 篇长文」变成多阶段自适应，题量、时长都缩短。"
      ],
      "sections": [
        {
          "kind": "points",
          "head": "新版结构",
          "items": [
            "35–48 题、18–29 分钟，阅读与听力改为多阶段自适应。",
            "阅读按模块整体计时，同一模块内可以返回修改（以官方界面为准）。"
          ]
        },
        {
          "kind": "rows",
          "head": "三类任务",
          "cols": [
            "任务",
            "考什么"
          ],
          "rows": [
            [
              "Complete the Words",
              "补全单词，考拼写与语境词汇"
            ],
            [
              "Read in Daily Life",
              "通知、邮件等日常文本"
            ],
            [
              "Read an Academic Passage",
              "学术说明文，最接近旧版题型"
            ]
          ]
        },
        {
          "kind": "points",
          "head": "备考要点",
          "items": [
            "每题平均不到 40 秒，先看题干再扫段落。",
            "词汇题先靠上下文猜，再回头验证。",
            "学术文抓「段首句 + 转折句 + 结论句」三处。"
          ]
        }
      ],
      "tips": [
        "新版不再考旧版综合写作与独立口语任务；阅读、听力按模块自适应，模块内可检查。",
        "逐题平均不到 40 秒，别在一道词义题上停留。"
      ]
    },
    {
      "id": "R6",
      "module": "translation",
      "exams": [
        "kaoyan1",
        "kaoyan2"
      ],
      "title": "考研翻译（英译汉）：现有翻译例库的反方向",
      "scenario": "句子每个词都认识，译成中文却不通顺；英语一每句 2 分丢一半",
      "intro": [
        "与四六级翻译的区别：现有 18 篇是汉译英，考研是英译汉。方向反过来，考法也不同——四六级看英文表达是否地道，考研看中文是否准确通顺、采分点有没有译到。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "两套考法",
          "cols": [
            "题型",
            "做法"
          ],
          "rows": [
            [
              "英语一（5 句划线句，10 分）",
              "先拆主干再补修饰；定语从句太长就拆成短句；被动语态可转主动或加「被」；名词转动词（the development of → 随着……的发展）；每句 3–4 分钟，宁准勿快。"
            ],
            [
              "英语二（约 150 词段落，15 分）",
              "先通读全段抓大意，再逐句译，最后连读一遍改掉「翻译腔」；遇到生词先用上下文定大意，别空着。"
            ]
          ]
        },
        {
          "kind": "samples",
          "head": "示例（仿题型，非真题）",
          "items": [
            {
              "q": "The assumption that technological progress will automatically translate into social well-being has been challenged by a growing number of scholars.",
              "a": "技术进步会自动转化为社会福祉，这一假设已受到越来越多学者的质疑。",
              "pts": [
                "assumption 假设（不是「假定」硬译）",
                "translate into 转化为",
                "well-being 福祉",
                "has been challenged by 受到……质疑（被动转主动更顺）",
                "同位语从句 that ... 拆出来单独成句"
              ]
            },
            {
              "q": "In recent years, an increasing number of young people have chosen to start their own businesses rather than seek stable jobs in large companies.",
              "a": "近年来，越来越多年轻人选择自主创业，而不是去大公司找一份稳定的工作。",
              "pts": [
                "an increasing number of 越来越多",
                "choose to do 选择做",
                "start their own businesses 自主创业",
                "rather than 而不是（并列结构译出对比）",
                "seek stable jobs 找一份稳定的工作"
              ]
            }
          ],
          "note": "遮住参考译文与采分点，先自己译，再点开对照。"
        }
      ],
      "tips": [
        "怎么自测：沿用翻译例库的「遮住译文」交互，方向反过来——显示英文原文，遮住中文参考译文，先自己译再点开；词块改成采分点。",
        "英译汉评分看「准确 + 通顺」：信息漏译、逻辑译反扣分最重；中文稍生硬但意思对，损失小于译错。"
      ]
    },
    {
      "id": "W1",
      "module": "writing",
      "exams": [
        "kaoyan1"
      ],
      "title": "图画作文：考研英语一大作文",
      "scenario": "图画描述占了半页、寓意只写一句；结尾没话说",
      "intro": [
        "大作文 20 分、160–200 词，小作文 10 分。三段各有任务，第一段别抢戏。"
      ],
      "sections": [
        {
          "kind": "steps",
          "head": "三段分工",
          "items": [
            "第一段：描述图画，2–3 句（谁在做什么 + 图下文字或对比）；超过 60 词，后面就不够写了。",
            "第二段：点明寓意并分析（主题句 + 2–3 句原因 / 影响）。",
            "第三段：评论或建议（个人、社会、政府挑两层）。"
          ]
        },
        {
          "kind": "pairs",
          "head": "描述与寓意句式（遮住英文，看中文说英文）",
          "q": "中文提示",
          "a": "英文句式",
          "rows": [
            [
              "正如漫画所生动描绘的……",
              "As is vividly depicted in the cartoon, ..."
            ],
            [
              "图中最突出的是……",
              "What stands out in the picture is that ..."
            ],
            [
              "图下的文字写着：「……」",
              "The caption below reads, \"...\""
            ],
            [
              "这幅图意在提醒我们……",
              "The picture is meant to remind us that ..."
            ],
            [
              "图虽简单，却传达了一个发人深省的信息：……",
              "Simple as the drawing is, it conveys a thought-provoking message: ..."
            ]
          ]
        }
      ],
      "tips": [
        "先点明寓意，再展开分析，别让阅卷人猜。",
        "记住一两个能用的句式就够，整段模板会被扣分。",
        "遮住英文列，看中文提示自己写一句，再点开对照。"
      ]
    },
    {
      "id": "W2",
      "module": "writing",
      "exams": [
        "kaoyan2",
        "ielts-a"
      ],
      "title": "图表作文：考研英语二 vs 雅思 A 类 Task 1",
      "scenario": "一张折线图 / 柱状图不知道先写什么；雅思 Task 1 写成了「分析原因」",
      "intro": [
        "同一张图，两场考试要写的东西不一样：考研英语二大作文 15 分、约 150 词；雅思 A 类 Task 1 ≥150 词、建议 20 分钟。先分清「只描述」还是「描述 + 分析」。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "同图不同写法",
          "cols": [
            "对比项",
            "考研英语二",
            "雅思 A 类 Task 1"
          ],
          "rows": [
            [
              "结构",
              "描述数据 → 分析原因（2 条）→ 结论 / 建议",
              "改写题目 → Overview（最显著特征 1–2 个）→ 分组描述细节"
            ],
            [
              "能否分析原因",
              "要写，第三段是得分点",
              "不写，只做客观描述；写了反而影响任务回应"
            ],
            [
              "时态",
              "图表年份用过去时，预测用将来时",
              "跟着图走：过去年份用过去时，无年份用现在时，预测用 will / is expected to"
            ],
            [
              "数据取舍",
              "抓 2–3 个关键数字",
              "抓总趋势、极值、对比，不逐个念数字"
            ]
          ]
        },
        {
          "kind": "pairs",
          "head": "万能句（遮住英文，看中文说英文）",
          "q": "中文",
          "a": "英文",
          "rows": [
            [
              "A 的占比从 2015 年的 20% 急剧上升到 2020 年的 45%，而 B 稳步下降。",
              "The proportion of A rose sharply from 20% in 2015 to 45% in 2020, while that of B declined steadily."
            ],
            [
              "总体而言，最显著的特征是……",
              "Overall, the most striking feature is that ..."
            ]
          ]
        }
      ],
      "tips": [
        "数字后接分词 accounting for ...，比再起一句简洁。",
        "数据词从词汇模块 V4「趋势与数据词」里挑，两个模块配合用。"
      ]
    },
    {
      "id": "W3",
      "module": "writing",
      "exams": [
        "ielts-a",
        "ielts-g",
        "toefl",
        "kaoyan1",
        "kaoyan2"
      ],
      "title": "议论文：雅思 Task 2、托福学术讨论与考研寓意段共用一套论证",
      "scenario": "雅思 250 词写不到、翻来覆去车轱辘话；托福学术讨论不知道要不要回应同学观点",
      "intro": [
        "文体不同，段内论证的结构是同一套：观点 → 解释 → 例证 → 回扣。四步缺一步，段就空。"
      ],
      "sections": [
        {
          "kind": "steps",
          "head": "一段一个中心",
          "items": [
            "观点句（topic sentence）：这一段的唯一主张，一句话说完。",
            "解释：为什么成立（因果 / 对比 / 定义）。",
            "例证：具体、能一句话说完（教育、科技、环境、工作、政府、健康）。",
            "回扣：把例子收回到观点，别让段尾悬着。"
          ]
        },
        {
          "kind": "rows",
          "head": "两种新写法",
          "cols": [
            "考试",
            "写法要点"
          ],
          "rows": [
            [
              "雅思 Task 2（≥250 词，40 分钟）",
              "四类题型：同意与否、双边讨论、利弊分析、问题与解决；开头别抄原题，用同义改写 + 亮立场；结尾不引入新观点。"
            ],
            [
              "托福学术讨论（Write for an Academic Discussion）",
              "读教授的问题和两位同学的观点，回应其中一位并给出自己的理由或新例子；不必写成完整满分作文，约 100 词；不要复述别人的话，开头直接亮观点。"
            ]
          ]
        }
      ],
      "tips": [
        "共用素材：教育、科技、环境、工作、政府、健康六个方向各备 2 个例子。",
        "和现有 18 篇范文不重复——范文只作结构参考，这里练的是不同文体的「段内论证」。",
        "考研寓意段同样用这四步：主题句点寓意 → 原因分析 → 例证 → 回扣结论。"
      ]
    },
    {
      "id": "W4",
      "module": "writing",
      "exams": [
        "kaoyan1",
        "kaoyan2",
        "ielts-g",
        "toefl"
      ],
      "title": "书信与邮件：考研小作文 / 雅思 G / 托福 Write an Email",
      "scenario": "称呼落款写错；雅思 G 书信语气太正式或太随便；托福邮件漏要点",
      "intro": [
        "三段骨架：第一句说明写信目的 → 中间展开细节（题目给的每个要点都要回应）→ 结尾致谢 / 期待回复。"
      ],
      "sections": [
        {
          "kind": "pairs",
          "head": "称呼与落款要配套（遮住右边，先自己想）",
          "q": "场景",
          "a": "配套写法",
          "rows": [
            [
              "不知道对方姓名（正式）",
              "Dear Sir or Madam, → Yours faithfully,"
            ],
            [
              "知道姓氏、不知名字",
              "Dear Mr Smith, → Yours sincerely,"
            ],
            [
              "朋友 / 熟人（非正式）",
              "Hi Tom, → Best wishes,"
            ]
          ]
        },
        {
          "kind": "points",
          "head": "三种语气",
          "items": [
            "正式：投诉、申请。",
            "半正式：咨询、建议。",
            "非正式：感谢、邀请。"
          ]
        },
        {
          "kind": "rows",
          "head": "两种考法",
          "cols": [
            "考试",
            "要点"
          ],
          "rows": [
            [
              "雅思 G Task 1（≥150 词）",
              "题目里的每个 bullet 对应一段或一句，漏一条就丢「任务完成」。"
            ],
            [
              "托福 Write an Email",
              "情境多为校园与学术（给教授、图书馆、房东），篇幅短、目的要第一句讲清，语气得体比辞藻重要；与考研小作文共用「目的—细节—收尾」结构。"
            ]
          ]
        }
      ],
      "tips": [
        "考研小作文 10 分、约 100 词；称呼和落款写错是直接扣分的低级错误。"
      ]
    },
    {
      "id": "W5",
      "module": "writing",
      "exams": [
        "toefl"
      ],
      "title": "造句与句子升级：托福 Build a Sentence 与通用句式",
      "scenario": "语法题凭语感；作文通篇简单句；想升级又怕写错",
      "intro": [
        "托福新版写作第一部分是 Build a Sentence（造句题），和考研、雅思的语法基础是同一回事：先把主干搭好，再挂修饰。"
      ],
      "sections": [
        {
          "kind": "points",
          "head": "托福造句题考什么",
          "items": [
            "词序、主谓一致、时态、从句连接、非谓语。",
            "先把主干搭好，再挂修饰，别逐词按中文顺序排。"
          ]
        },
        {
          "kind": "rows",
          "head": "升级四式",
          "cols": [
            "手法",
            "示例"
          ],
          "rows": [
            [
              "并列改从句",
              "because / although / while 把两个简单句并成主从"
            ],
            [
              "简单句改非谓语",
              "Knowing the risk, they ..."
            ],
            [
              "强调与倒装",
              "It was ... that ... / Not only does it ..."
            ],
            [
              "名词化",
              "The rapid development of ... has ..."
            ]
          ]
        }
      ],
      "tips": [
        "底线：语法错误的复杂句不如正确的简单句。一篇文章升级 2–3 句就够，其余保持准确。"
      ]
    },
    {
      "id": "W6",
      "module": "writing",
      "exams": [
        "ielts-a",
        "ielts-g",
        "toefl",
        "kaoyan1",
        "kaoyan2"
      ],
      "title": "评分维度对照，以及怎么接到现有 AI 批改上",
      "scenario": "不知道自己作文被按什么标准打分；现有批改只按 15 分制 CET",
      "intro": [
        "站里的 AI 批改按四六级 15 分制给分；要扩展到雅思、托福、考研，只需换一套评分维度和字数要求。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "评分维度对照",
          "cols": [
            "考试 / 任务",
            "分值或分制",
            "时间 / 字数",
            "评分看什么"
          ],
          "rows": [
            [
              "雅思写作 Task 2",
              "0–9 分，评分四维各占该任务分的 25%",
              "40 分钟，≥250 词",
              "任务回应 TR、连贯衔接 CC、词汇资源 LR、语法多样与准确 GRA"
            ],
            [
              "托福写作（2026）",
              "1–6 分档，0.5 进档",
              "23 分钟 12 题",
              "造句题看语法；邮件与学术讨论看任务完成、语法准确和得体"
            ],
            [
              "考研一 大作文",
              "20 分（小作文 10 分）",
              "160–200 词",
              "内容切题、结构、语言、字数分档"
            ],
            [
              "考研二 大作文",
              "15 分（小作文 10 分）",
              "约 150 词",
              "数据描述准确、原因合理、语言与结构"
            ]
          ]
        },
        {
          "kind": "points",
          "head": "接入方式",
          "items": [
            "现有批改提示词是 15 分制 CET；扩到跨考试时给请求加一个 examProfile：考试、任务、评分维度、字数、限时。",
            "返回字段沿用「四维得分 / 亮点 / 问题 / 提分建议 / 改写示范」，只换维度：雅思换成 TR / CC / LR / GRA，考研换成内容 / 结构 / 语言 / 规范。",
            "缓存键带上前缀，别和六级批改互相覆盖。"
          ]
        }
      ],
      "tips": [
        "这一页是方案说明；api.html 的评分提示词目前仍是 15 分制 CET，真正扩到跨考试批改要按上面的 examProfile 改请求。"
      ]
    },
    {
      "id": "L1",
      "module": "listening",
      "exams": [
        "ielts-a",
        "ielts-g"
      ],
      "title": "雅思听力：四部分、口音、拼写",
      "scenario": "平时听四六级还行，雅思一上地图题就懵；听出来了但拼错",
      "intro": [
        "约 30 分钟 40 题，录音只播一遍，带英、澳、新、美、加口音。A 类和 G 类听力同卷。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "四个部分",
          "cols": [
            "部分",
            "内容",
            "题型"
          ],
          "rows": [
            [
              "Part 1",
              "日常对话（预订、咨询）",
              "填表 / 填空"
            ],
            [
              "Part 2",
              "独白介绍",
              "地图、单选"
            ],
            [
              "Part 3",
              "学术讨论（2–4 人讨论作业）",
              "单选 / 匹配，注意改口和修正"
            ],
            [
              "Part 4",
              "学术讲座",
              "连续填空"
            ]
          ]
        },
        {
          "kind": "points",
          "head": "机考注意",
          "items": [
            "答案直接敲进电脑，听力结束后只有约 2 分钟检查。",
            "拼写、单复数、大小写错了都不给分。"
          ]
        },
        {
          "kind": "points",
          "head": "听前预判",
          "items": [
            "读题时间先圈关键词，预判空格要填的是名词、数字还是形容词。",
            "听到 but / actually / in fact 后面的内容优先。"
          ]
        }
      ],
      "tips": [
        "易拼错词见词汇模块 V5「听写易错词」；拼写按雅思听力标准要求，别按读音猜。"
      ]
    },
    {
      "id": "L2",
      "module": "listening",
      "exams": [
        "toefl"
      ],
      "title": "托福听力 2026：四类任务与笔记法",
      "scenario": "学术讲座听不完、笔记记了一堆用不上；不知道新版考什么题型",
      "intro": [
        "2026-01-21 起托福听力改为多阶段自适应，题量、时长都缩短，题型重排为四类。"
      ],
      "sections": [
        {
          "kind": "points",
          "head": "新版结构",
          "items": [
            "35–47 题、18–29 分钟，多阶段自适应。",
            "四类任务：Listen and Choose a Response（听短对话选回应）、Listen to a Conversation（对话）、Listen to an Announcement（校园公告）、Listen to an Academic Talk（学术讲座）。"
          ]
        },
        {
          "kind": "points",
          "head": "笔记只记五类",
          "items": [
            "名词 / 术语、数字、转折（however / but / actually）、因果（because / so / lead to）、列举（first / another / finally）。长句不抄。",
            "讲座结构：定义 → 例子 → 对比 → 结论；听到 Today we'll talk about ... 就开始记主干。"
          ]
        }
      ],
      "tips": [
        "据新版说明，听力按题推进、提交后不能回改，所以听完先锁定再点下一步。"
      ]
    },
    {
      "id": "S1",
      "module": "speaking",
      "exams": [
        "ielts-a",
        "ielts-g"
      ],
      "title": "雅思口语：三部分与话题卡",
      "scenario": "Part 2 一分钟准备不知道写什么；Part 3 一问就卡壳",
      "intro": [
        "11–14 分钟，A / G 同卷。流利不等于语速快，是少长时间停顿、少自我纠正。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "三部分",
          "cols": [
            "部分",
            "内容",
            "时长"
          ],
          "rows": [
            [
              "Part 1",
              "日常问答（家乡、学习工作、爱好）",
              "4–5 分钟"
            ],
            [
              "Part 2",
              "话题卡：准备 1 分钟，陈述 1–2 分钟",
              "约 3–4 分钟"
            ],
            [
              "Part 3",
              "围绕 Part 2 的抽象讨论",
              "4–5 分钟"
            ]
          ]
        },
        {
          "kind": "steps",
          "head": "Part 2 框架",
          "items": [
            "按题卡四个要点各写 2–3 个关键词（who / what / when / where + why + how you feel）。",
            "用「总—分—感」讲：先一句回答题卡，再展开细节，最后说感受或启示。",
            "别背整篇，会被听出来。"
          ]
        },
        {
          "kind": "steps",
          "head": "Part 3 回答法",
          "items": [
            "先表态，再给理由，再给例子，最后收一句。",
            "题没听清可以请考官重复：Could you please repeat the question?"
          ]
        },
        {
          "kind": "samples",
          "head": "示例（遮住示范，先自己说 60 秒）",
          "items": [
            {
              "q": "Part 2 话题卡：Describe a skill you learned that was difficult at first. You should say: what it was, when and where you learned it, how you learned it, and explain how you felt when you finally mastered it.",
              "a": "I'd like to talk about learning to swim, which was really hard for me at the beginning. I started taking lessons about three years ago at a pool near my home, and at first I was so afraid of the water that I could hardly put my face in it. My coach asked me to practise breathing and kicking for a whole month before I could swim a single length. What made it easier was going twice a week with a friend, so we could encourage each other. When I finally swam 50 metres without stopping, I felt incredibly proud — it taught me that progress often comes slowly before it suddenly feels natural.",
              "pts": [
                "开头一句直接点题（总）",
                "四个要点按题卡顺序展开（分）",
                "结尾落在感受 / 启示（感）",
                "用词口语化：really hard, so afraid, a single length, incredibly proud"
              ]
            },
            {
              "q": "Part 3：Do you think adults learn new skills more slowly than children?",
              "a": "I think they often do, though not because of ability. Adults usually have less free time and are more afraid of making mistakes, while children treat learning as play and practise without worrying about embarrassment. That said, adults can learn faster when they are motivated — for example, a colleague of mine picked up basic Spanish in six months because she needed it for work.",
              "pts": [
                "先表态（I think ... though ...）",
                "给理由（时间少、怕出错 vs 当成玩）",
                "给例子（同事半年学西语）",
                "最后收一句（That said ...）"
              ]
            }
          ],
          "note": "先按题卡准备 1 分钟、自己说，再点开对照结构（总—分—感）。"
        }
      ],
      "tips": [
        "评分四项各 25%：流利与连贯 FC、词汇资源 LR、语法多样与准确 GRA、发音 P。",
        "遮住示范，先自己录音说 60 秒，再对照结构（总—分—感）而不是逐句背。"
      ]
    },
    {
      "id": "S2",
      "module": "speaking",
      "exams": [
        "toefl"
      ],
      "title": "托福口语 2026：听句复述与模拟面试",
      "scenario": "旧版独立口语 / 综合口语的备考资料失效；口音、连读听不出来",
      "intro": [
        "11 题约 8 分钟，两种任务。新版不再考旧版四项任务，也不设统一准备时间。"
      ],
      "sections": [
        {
          "kind": "rows",
          "head": "两种任务",
          "cols": [
            "任务",
            "考什么"
          ],
          "rows": [
            [
              "Listen and Repeat",
              "听一句复述一句，考短时记忆、连读弱读和语音模仿"
            ],
            [
              "Take an Interview",
              "模拟面试，考官连续提问、即时作答"
            ]
          ]
        },
        {
          "kind": "steps",
          "head": "怎么练",
          "items": [
            "每天 10 分钟影子跟读——放一句、延迟半秒跟读，录音回放对比语音和断句。",
            "面试题用「观点 → 理由 → 细节」三句话组织，控制在十几秒。"
          ]
        },
        {
          "kind": "samples",
          "head": "示例（遮住示范，先自己说）",
          "items": [
            {
              "q": "Listen and Repeat：The library will close early on Friday because of the storm warning.",
              "a": "（跟读要点：重音在 library / early / Friday / storm warning；because of 连读；句尾降调。）示范：The library will close early on Friday because of the storm warning.",
              "pts": [
                "短时记忆抓主干：who + what + when + why",
                "because of 后不拆开，整块连读"
              ]
            },
            {
              "q": "Take an Interview：Do you prefer studying alone or in a group?",
              "a": "I prefer studying in a group, mainly because I can test my understanding by explaining things to others. For example, last semester, I prepared for a biology exam with two classmates, and we each taught one chapter — it was much faster than reading everything on my own.",
              "pts": [
                "观点 → 理由 → 细节三句成型",
                "细节要具体（last semester, two classmates, one chapter）"
              ]
            }
          ],
          "note": "先自己说，再点开看示范。"
        }
      ],
      "tips": [
        "评分：口语单科 1–6 分、0.5 进档；语法小错不妨碍理解时不至于掉档，听不懂问题可以请求重复。"
      ]
    },
    {
      "id": "S3",
      "module": "speaking",
      "exams": [
        "kaoyan1",
        "kaoyan2"
      ],
      "title": "考研复试口语：初试不考，复试才考",
      "scenario": "复试英语面试；自我介绍背得滚瓜烂熟、一被追问就慌",
      "intro": [
        "考研英语一、英语二初试都不考听力口语；复试的英语面试因院校而异，下面是最常见的环节与准备方式。"
      ],
      "sections": [
        {
          "kind": "points",
          "head": "复试常见环节",
          "items": [
            "自我介绍（1 分钟左右）、专业相关问题、朗读并翻译一段短文、话题陈述或小组讨论；部分院校另有听力笔试，以目标院校通知为准。"
          ]
        },
        {
          "kind": "steps",
          "head": "自我介绍三段",
          "items": [
            "我是谁 / 本科背景与兴趣。",
            "为什么读这个专业、做过什么。",
            "读研计划。",
            "60–90 秒，留一两个能被追问的点。"
          ]
        },
        {
          "kind": "samples",
          "head": "示例（遮住示范，先自己说 60 秒）",
          "items": [
            {
              "q": "Please introduce yourself briefly.",
              "a": "Good morning, professors. I'm Li Ming, a senior majoring in English at a university in Wuhan. I've always been interested in how languages are learned, so besides my courses I worked as a volunteer tutor for two years. That experience led me to choose applied linguistics for my graduate study. If I'm admitted, I hope to focus on second-language acquisition and do some classroom research. Thank you.",
              "pts": [
                "第一段：身份、专业、兴趣（一句一个信息）",
                "第二段：与报考专业相关的经历（volunteer tutor）",
                "第三段：读研计划（方向 + 想做的小研究）",
                "留一个能被追问的点，别把话说满"
              ]
            }
          ],
          "note": "先自己录音说 60–90 秒，再点开对照三段结构。"
        }
      ],
      "tips": [
        "准备清单：20 个本专业英文术语；3 个「为什么选这个专业 / 学校」的回答。",
        "听不懂时用 I'm sorry, could you say that again?，别硬答。"
      ]
    }
  ]
};
