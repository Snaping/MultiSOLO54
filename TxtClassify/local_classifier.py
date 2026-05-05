import json
from pathlib import Path
from collections import defaultdict

class KeywordTextClassifier:
    def __init__(self):
        self.labels = ["科技", "娱乐", "体育", "财经", "旅游", "教育", "汽车", "房产", "游戏", "其他"]
        self.num_labels = len(self.labels)
        self.keyword_scores = self._build_keyword_scores()

    def _build_keyword_scores(self):
        keyword_scores = defaultdict(lambda: [0.0] * self.num_labels)
        
        keywords_by_label = [
            {"科技": ["手机", "电脑", "芯片", "软件", "互联网", "技术", "AI", "人工智能", "科技", "数据", "云计算", "5G", "苹果", "iPhone", "华为", "鸿蒙", "发布", "新款", "性能", "提升", "处理器", "系统", "应用", "开发", "程序", "网站", "服务器", "网络", "智能", "机器人", "算法", "大数据", "物联网"]},
            {"娱乐": ["电影", "明星", "电视剧", "综艺", "演唱会", "娱乐", "歌曲", "节目", "票房", "出演", "收视率", "演员", "导演", "拍摄", "上映", "首播", "综艺", "真人秀", "音乐", "唱片", "专辑", "粉丝", "偶像"]},
            {"体育": ["足球", "篮球", "比赛", "冠军", "体育", "运动员", "世界杯", "NBA", "季后赛", "晋级", "联赛", "球队", "教练", "比分", "胜利", "决赛", "锦标赛", "羽毛球", "乒乓球", "田径", "游泳", "跳水"]},
            {"财经": ["股票", "经济", "金融", "投资", "财经", "市场", "公司", "上市", "A股", "指数", "汇率", "上涨", "下跌", "收盘", "开盘", "基金", "银行", "保险", "债券", "期货", "贸易", "企业", "利润", "营收"]},
            {"旅游": ["旅游", "景点", "风景", "游客", "旅行", "酒店", "景区", "张家界", "西湖", "雷峰塔", "故宫", "长城", "黄山", "泰山", "门票", "攻略", "路线", "行程", "度假", "观光", "风景", "名胜"]},
            {"教育": ["教育", "学校", "考试", "学习", "学生", "考研", "培训", "教育部", "政策", "课程", "教材", "教师", "校园", "招生", "毕业", "升学", "高考", "中考", "留学", "学位", "学术"]},
            {"汽车": ["汽车", "电动车", "特斯拉", "比亚迪", "车型", "续航", "电动汽车", "燃油", "SUV", "轿车", "豪华", "新能源", "充电", "电池", "智能驾驶", "自动驾驶", "引擎", "变速箱"]},
            {"房产": ["房价", "房产", "楼盘", "买房", "住宅", "地产", "成交", "均价", "开盘", "预售", "户型", "面积", "装修", "物业", "小区", "别墅", "公寓", "写字楼", "商铺"]},
            {"游戏": ["游戏", "电竞", "玩家", "手游", "王者荣耀", "英雄联盟", "版本", "英雄", "皮肤", "副本", "任务", "装备", "升级", "服务器", "公测", "内测", "手游", "端游", "网游"]},
            {"其他": ["天气", "生活", "日常", "新闻", "今天", "明天", "昨天", "时间", "日期", "报道", "消息", "事件", "情况", "问题", "事情", "现象"]}
        ]
        
        for label_idx, label_dict in enumerate(keywords_by_label):
            for label, keywords in label_dict.items():
                for keyword in keywords:
                    keyword_scores[keyword][label_idx] = 1.0
        
        return keyword_scores

    def predict(self, texts, top_k=3):
        if isinstance(texts, str):
            texts = [texts]

        results = []
        for text in texts:
            scores = [0.0] * self.num_labels
            keyword_matches = []

            for length in range(4, 0, -1):
                i = 0
                while i <= len(text) - length:
                    substring = text[i:i+length]
                    if substring in self.keyword_scores:
                        keyword_matches.append(substring)
                        for label_idx in range(self.num_labels):
                            scores[label_idx] += self.keyword_scores[substring][label_idx]
                        i += length
                        continue
                    i += 1

            if sum(scores) == 0:
                scores[self.labels.index("其他")] = 1.0

            total = sum(scores)
            if total > 0:
                probs = [s / total for s in scores]
            else:
                probs = [1.0 / self.num_labels] * self.num_labels

            probs = self._softmax(scores)

            top_indices = sorted(range(self.num_labels), key=lambda i: probs[i], reverse=True)[:top_k]

            text_result = {
                'text': text,
                'predictions': []
            }
            for idx in top_indices:
                text_result['predictions'].append({
                    'label_id': idx,
                    'label': self.labels[idx],
                    'probability': round(probs[idx], 4)
                })
            results.append(text_result)

        return results

    def _softmax(self, scores):
        max_score = max(scores)
        exp_scores = []
        for s in scores:
            diff = s - max_score
            if diff < -700:
                exp_scores.append(0.0)
            else:
                try:
                    exp_scores.append(pow(2.718281828, diff))
                except:
                    exp_scores.append(0.0)
        total = sum(exp_scores)
        if total == 0:
            return [1.0 / len(scores)] * len(scores)
        return [e / total for e in exp_scores]

    def get_model_info(self):
        return {
            'model_name': 'KeywordTextClassifier',
            'num_labels': self.num_labels,
            'labels': [{'id': i, 'name': label} for i, label in enumerate(self.labels)],
            'max_length': 1000,
            'device': 'cpu'
        }

    def is_model_loaded(self):
        return True

    def save_model(self, save_path):
        Path(save_path).mkdir(parents=True, exist_ok=True)
        model_data = {
            'labels': self.labels,
            'keyword_scores': {k: list(v) for k, v in self.keyword_scores.items()}
        }
        with open(Path(save_path) / "model.json", 'w', encoding='utf-8') as f:
            json.dump(model_data, f, ensure_ascii=False, indent=2)
        return True

    def load_model(self, model_path=None):
        return True

def train_local_model():
    classifier = KeywordTextClassifier()
    model_path = Path(__file__).parent / "models" / "keyword_classifier"
    classifier.save_model(str(model_path))
    print(f"Model saved to: {model_path}")
    return classifier

if __name__ == "__main__":
    classifier = train_local_model()
    
    test_texts = [
        "苹果发布新款iPhone手机，搭载最新芯片",
        "电影票房突破50亿",
        "世界杯足球赛法国队夺冠",
        "A股三大指数集体上涨",
        "张家界国家森林公园风景优美",
        "教育部发布中小学课外培训最新政策",
        "特斯拉新款电动汽车续航里程达到600公里",
        "北京房价连续三个月上涨",
        "王者荣耀新版本上线，新增多位英雄",
        "今天天气不错，适合户外运动"
    ]
    
    results = classifier.predict(test_texts, top_k=3)
    for result in results:
        print(f"\n文本: {result['text']}")
        for pred in result['predictions']:
            print(f"  - {pred['label']}: {pred['probability']:.4f}")
