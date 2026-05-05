import torch
from torch.utils.data import Dataset, DataLoader
from transformers import BertTokenizer, BertForSequenceClassification
from config import CONFIG
import json
from pathlib import Path

class TextClassificationDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_length=128):
        self.texts = texts
        self.labels = labels
        self.tokenizer = tokenizer
        self.max_length = max_length

    def __len__(self):
        return len(self.texts)

    def __getitem__(self, idx):
        text = self.texts[idx]
        label = self.labels[idx]

        encoding = self.tokenizer(
            text,
            add_special_tokens=True,
            max_length=self.max_length,
            padding='max_length',
            truncation=True,
            return_tensors='pt'
        )

        return {
            'input_ids': encoding['input_ids'].flatten(),
            'attention_mask': encoding['attention_mask'].flatten(),
            'labels': torch.tensor(label, dtype=torch.long)
        }

class BERTClassifier:
    def __init__(self, model_name=None, num_labels=None):
        self.model_name = model_name or CONFIG['model_name']
        self.num_labels = num_labels or CONFIG['num_labels']
        self.tokenizer = BertTokenizer.from_pretrained(self.model_name)
        self.model = None

    def prepare_dataset(self, texts, labels):
        dataset = TextClassificationDataset(texts, labels, self.tokenizer, CONFIG['max_length'])
        return dataset

    def create_model(self):
        self.model = BertForSequenceClassification.from_pretrained(
            self.model_name,
            num_labels=self.num_labels
        )
        return self.model

    def load_model(self, model_path):
        self.model = BertForSequenceClassification.from_pretrained(
            model_path,
            num_labels=self.num_labels
        )
        return self.model

    def save_model(self, save_path):
        if self.model is not None:
            self.model.save_pretrained(save_path)
            self.tokenizer.save_pretrained(save_path)
            return True
        return False

    def predict(self, texts, top_k=3):
        if self.model is None:
            raise ValueError("Model not loaded. Please load or train a model first.")

        self.model.eval()

        if isinstance(texts, str):
            texts = [texts]

        encodings = self.tokenizer(
            texts,
            add_special_tokens=True,
            max_length=CONFIG['max_length'],
            padding='max_length',
            truncation=True,
            return_tensors='pt'
        )

        with torch.no_grad():
            outputs = self.model(
                input_ids=encodings['input_ids'],
                attention_mask=encodings['attention_mask']
            )

        logits = outputs.logits
        probs = torch.softmax(logits, dim=1)

        top_k_probs, top_k_indices = torch.topk(probs, k=top_k, dim=1)

        results = []
        for i, text in enumerate(texts):
            text_result = {
                'text': text,
                'predictions': []
            }
            for j in range(top_k):
                label_id = top_k_indices[i][j].item()
                prob = top_k_probs[i][j].item()
                text_result['predictions'].append({
                    'label_id': label_id,
                    'label': CONFIG['labels'][label_id],
                    'probability': round(prob, 4)
                })
            results.append(text_result)

        return results

def load_training_data(data_path):
    with open(data_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    texts = [item['text'] for item in data]
    labels = [item['label'] for item in data]

    return texts, labels

def create_sample_data():
    sample_data = [
        {"text": "苹果发布新款iPhone手机，搭载最新A系列芯片", "label": 0},
        {"text": "电影《你好，李焕英》票房突破50亿", "label": 1},
        {"text": "世界杯足球赛决赛法国队战胜阿根廷队夺冠", "label": 2},
        {"text": "A股三大指数今日集体上涨，沪指涨逾2%", "label": 3},
        {"text": "张家界国家森林公园风景优美，游客众多", "label": 4},
        {"text": "教育部发布中小学课外培训最新政策", "label": 5},
        {"text": "特斯拉新款电动汽车续航里程达到600公里", "label": 6},
        {"text": "北京房价连续三个月上涨，成交量增加", "label": 7},
        {"text": "王者荣耀新版本上线，新增多位英雄", "label": 8},
        {"text": "今天天气不错，适合户外运动", "label": 9},
        {"text": "华为发布鸿蒙操作系统，用户超过1亿", "label": 0},
        {"text": "某明星出演新剧收视率创新高", "label": 1},
        {"text": "NBA季后赛湖人队淘汰勇士队晋级", "label": 2},
        {"text": "人民币汇率升值，出口企业受影响", "label": 3},
        {"text": "杭州西湖雷峰塔游客络绎不绝", "label": 4},
        {"text": "考研报名人数再创新高，竞争激烈", "label": 5},
        {"text": "比亚迪电动汽车销量全球第一", "label": 6},
        {"text": "上海新房均价突破10万一平米", "label": 7},
        {"text": "英雄联盟全球总决赛EDG夺冠", "label": 8},
        {"text": "明天预计有雨，记得带伞", "label": 9},
    ]

    data_path = Path(__file__).parent / "data" / "sample_data.json"
    data_path.parent.mkdir(exist_ok=True)

    with open(data_path, 'w', encoding='utf-8') as f:
        json.dump(sample_data, f, ensure_ascii=False, indent=2)

    return str(data_path)
