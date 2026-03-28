import { Contact } from '../store/useChatStore';

export interface ForumPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  title: string;
  content: string;
  category: string;
  timestamp: number;
  likes: number;
  isLiked: boolean;
  commentsCount: number;
}

export interface ForumComment {
  id: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  timestamp: number;
  likes: number;
}

const CATEGORIES = ['科技', '情感', '游戏', '日常', '吐槽'];

const CORPUS = {
  '科技': [
    { title: '大家觉得今年的新手机怎么样？', content: '感觉现在的手机创新越来越少了，除了摄像头还是摄像头。' },
    { title: 'AI 真的会取代程序员吗？', content: '最近试了一下各种 AI 工具，写代码确实快了很多，有点焦虑。' },
    { title: '折叠屏手机到底好不好用？', content: '想入手一个折叠屏，但是担心屏幕耐用性，有用过的兄弟分享下吗？' },
    { title: '现在的显卡价格也太离谱了', content: '想组个电脑，一看显卡价格直接劝退，还是继续用我的 1060 吧。' }
  ],
  '情感': [
    { title: '异地恋真的有结果吗？', content: '和女朋友异地两年了，最近感觉交流越来越少，好累。' },
    { title: '如何委婉地拒绝一个不喜欢的人？', content: '有个同事一直在追求我，但我真的对他没感觉，又不想弄得太尴尬。' },
    { title: '结婚一定要买房吗？', content: '女朋友家里要求必须有房才能结婚，但我现在的工资真的买不起。' },
    { title: '大家都是怎么走出失恋的？', content: '分手一个月了，还是每天都会想起她，感觉生活失去了意义。' }
  ],
  '游戏': [
    { title: '最近有什么好玩的单机游戏推荐吗？', content: '刚通关了黑神话，现在进入了电子阳痿期，求推荐。' },
    { title: '现在的网游环境也太差了吧', content: '打个排位全是喷子，真的心累，还是玩单机舒服。' },
    { title: '大家觉得游戏掌机是智商税吗？', content: '最近想买个 Steam Deck，但是怕买回来吃灰。' },
    { title: '有没有一起组队打游戏的兄弟？', content: '主玩 LOL 和瓦，来几个心态好的，不压力队友的。' }
  ],
  '日常': [
    { title: '今天的午饭又不知道吃什么了', content: '每天最纠结的时候就是点外卖的时候，大家有什么推荐的吗？' },
    { title: '现在的年轻人压力真的很大', content: '每天加班到深夜，工资也就够个房租水电，感觉看不到未来。' },
    { title: '大家平时都有什么爱好？', content: '除了刷手机和睡觉，感觉自己已经没有其他爱好了。' },
    { title: '周末大家都去哪里玩？', content: '想出去走走，但是又不想去人挤人的景点。' }
  ],
  '吐槽': [
    { title: '公司的奇葩规定也太多了', content: '迟到一分钟扣五十，加班到十点没加班费，真的想辞职了。' },
    { title: '现在的外卖配送费也太贵了吧', content: '点个二十块的外卖，配送费要六块，真的吃不起了。' },
    { title: '为什么现在的电视剧都这么难看？', content: '全是流量明星，演技尴尬，剧本也稀碎，真的看不下去。' },
    { title: '吐槽一下现在的共享充电宝', content: '充得慢还贵，借的时候好借，还的时候到处找不到地方。' }
  ]
};

const COMMENT_CORPUS = [
  '确实，我也这么觉得。',
  '楼主说得对，深有感触。',
  '这题我会，听我细细道来...',
  '纯路人，觉得这事儿没那么简单。',
  '笑死，这也能吐槽？',
  '前排围观，坐等反转。',
  '只有我一个人觉得不好看吗？',
  '兄弟，看开点，生活还是美好的。',
  '建议直接辞职，这种公司不待也罢。',
  '太真实了，简直是在演我。',
  '蹲一个后续。',
  '现在的网络环境真是越来越看不懂了。',
  '赞同，现在的创新确实遇到了瓶颈。',
  '我觉得还是看个人需求吧，不能一概而论。',
  '这波我站楼主。',
  '虽然但是，我觉得还是有优点的。',
  '别问，问就是买买买！',
  '这种事情见怪不怪了。',
  '现在的社会就是这么现实。',
  '加油，一切都会好起来的。'
];

const RANDOM_NAMES = ['匿名用户', '路人甲', '吃瓜群众', '资深潜水员', '键盘侠', '正义使者', '萌新求带', '大明白', '杠精本精', '快乐小肥宅'];

export class ForumContentEngine {
  static generatePosts(contacts: Contact[], count: number = 20): ForumPost[] {
    const posts: ForumPost[] = [];
    for (let i = 0; i < count; i++) {
      let category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
      
      let authorName = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
      let authorAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${authorName}`;
      let authorId = `user_${Math.random()}`;

      // 15% chance to use a real contact
      if (Math.random() < 0.15 && contacts.length > 0) {
        const contact = contacts[Math.floor(Math.random() * contacts.length)];
        authorName = contact.name;
        authorAvatar = contact.avatar;
        authorId = contact.id;

        // Persona-based category filtering
        const persona = contact.persona.toLowerCase();
        if (persona.includes('妈') || persona.includes('情感') || persona.includes('生活')) {
          category = Math.random() > 0.5 ? '日常' : '情感';
        } else if (persona.includes('智') || persona.includes('科技') || persona.includes('游戏') || persona.includes('程序员')) {
          category = Math.random() > 0.5 ? '科技' : '游戏';
        } else if (persona.includes('吐槽') || persona.includes('毒舌')) {
          category = '吐槽';
        }
      }

      const corpusList = CORPUS[category as keyof typeof CORPUS];
      const template = corpusList[Math.floor(Math.random() * corpusList.length)];

      // Realistic timestamps: some recent, some older
      // 0-2 hours ago (40%), 2-24 hours ago (40%), 1-7 days ago (20%)
      let timestamp: number;
      const rand = Math.random();
      if (rand < 0.4) {
        timestamp = Date.now() - Math.floor(Math.random() * 7200000); // 0-2h
      } else if (rand < 0.8) {
        timestamp = Date.now() - Math.floor(Math.random() * 86400000); // 0-24h
      } else {
        timestamp = Date.now() - Math.floor(Math.random() * 86400000 * 7); // 0-7d
      }

      posts.push({
        id: `post_${Date.now()}_${i}`,
        authorId,
        authorName,
        authorAvatar,
        title: template.title,
        content: template.content,
        category,
        timestamp,
        likes: Math.floor(Math.random() * 500),
        isLiked: false,
        commentsCount: Math.floor(Math.random() * 50)
      });
    }
    return posts.sort((a, b) => b.timestamp - a.timestamp);
  }

  static generateComments(contacts: Contact[], count: number): ForumComment[] {
    const comments: ForumComment[] = [];
    for (let i = 0; i < count; i++) {
      let authorName = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
      let authorAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${authorName}`;

      // 15% chance to use a real contact
      if (Math.random() < 0.15 && contacts.length > 0) {
        const contact = contacts[Math.floor(Math.random() * contacts.length)];
        authorName = contact.name;
        authorAvatar = contact.avatar;
      }

      comments.push({
        id: `comment_${Date.now()}_${i}`,
        authorName,
        authorAvatar,
        content: COMMENT_CORPUS[Math.floor(Math.random() * COMMENT_CORPUS.length)],
        timestamp: Date.now() - Math.floor(Math.random() * 3600000 * 24), // Within last 24h
        likes: Math.floor(Math.random() * 50)
      });
    }
    return comments.sort((a, b) => b.timestamp - a.timestamp);
  }
}
