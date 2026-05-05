import jieba

class ChineseSegmenter:
    def __init__(self):
        jieba.setLogLevel(jieba.logging.WARN)

    def segment(self, text, mode='default'):
        if mode == 'search':
            return list(jieba.cut_for_search(text))
        elif mode == 'tokenize':
            return list(jieba.cut(text, HMM=True))
        else:
            return list(jieba.cut(text, cut_all=False, HMM=True))

    def segment_batch(self, texts, mode='default'):
        return [self.segment(text, mode) for text in texts]

SEGMENTER = ChineseSegmenter()

def segment_text(text, mode='default'):
    return SEGMENTER.segment(text, mode)

def segment_batch(texts, mode='default'):
    return SEGMENTER.segment_batch(texts, mode)
