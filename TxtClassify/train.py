import torch
from torch.optim import AdamW
from transformers import get_linear_schedule_with_warmup
from torch.utils.data import DataLoader
from bert_classifier import BERTClassifier, load_training_data, create_sample_data
from config import CONFIG, get_device, DEVICE
import json
from pathlib import Path
import time

def train_epoch(model, dataloader, optimizer, scheduler, device):
    model.train()
    total_loss = 0
    correct = 0
    total = 0

    for batch_idx, batch in enumerate(dataloader):
        input_ids = batch['input_ids'].to(device)
        attention_mask = batch['attention_mask'].to(device)
        labels = batch['labels'].to(device)

        optimizer.zero_grad()

        outputs = model(
            input_ids=input_ids,
            attention_mask=attention_mask,
            labels=labels
        )

        loss = outputs.loss
        logits = outputs.logits

        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
        optimizer.step()
        scheduler.step()

        total_loss += loss.item()

        predictions = torch.argmax(logits, dim=1)
        correct += (predictions == labels).sum().item()
        total += labels.size(0)

        if (batch_idx + 1) % 10 == 0:
            print(f"  Batch {batch_idx + 1}/{len(dataloader)}, Loss: {loss.item():.4f}, Acc: {correct/total:.4f}")

    return total_loss / len(dataloader), correct / total

def evaluate(model, dataloader, device):
    model.eval()
    total_loss = 0
    correct = 0
    total = 0

    with torch.no_grad():
        for batch in dataloader:
            input_ids = batch['input_ids'].to(device)
            attention_mask = batch['attention_mask'].to(device)
            labels = batch['labels'].to(device)

            outputs = model(
                input_ids=input_ids,
                attention_mask=attention_mask,
                labels=labels
            )

            loss = outputs.loss
            logits = outputs.logits

            total_loss += loss.item()

            predictions = torch.argmax(logits, dim=1)
            correct += (predictions == labels).sum().item()
            total += labels.size(0)

    return total_loss / len(dataloader), correct / total

def train_model(data_path=None, model_save_path=None, epochs=None, batch_size=None):
    data_path = data_path or create_sample_data()
    model_save_path = model_save_path or str(Path(__file__).parent / "models" / "bert_classifier")
    epochs = epochs or CONFIG['epochs']
    batch_size = batch_size or CONFIG['batch_size']

    print("=" * 60)
    print("BERT Text Classification Training")
    print("=" * 60)
    print(f"Device: {DEVICE}")
    print(f"Data path: {data_path}")
    print(f"Model save path: {model_save_path}")
    print(f"Epochs: {epochs}")
    print(f"Batch size: {batch_size}")
    print("=" * 60)

    classifier = BERTClassifier()

    print("\n[1/6] Loading training data...")
    texts, labels = load_training_data(data_path)
    print(f"  Loaded {len(texts)} samples")

    print("\n[2/6] Preparing dataset...")
    dataset = classifier.prepare_dataset(texts, labels)
    dataloader = DataLoader(dataset, batch_size=batch_size, shuffle=True)
    print(f"  Dataset prepared with {len(dataset)} samples")

    print("\n[3/6] Creating model...")
    model = classifier.create_model()
    model.to(DEVICE)
    print(f"  Model created: {CONFIG['model_name']}")

    print("\n[4/6] Setting up optimizer and scheduler...")
    optimizer = AdamW(model.parameters(), lr=CONFIG['learning_rate'])
    total_steps = len(dataloader) * epochs
    scheduler = get_linear_schedule_with_warmup(
        optimizer,
        num_warmup_steps=CONFIG['warmup_steps'],
        num_training_steps=total_steps
    )
    print(f"  Optimizer: AdamW (lr={CONFIG['learning_rate']})")
    print(f"  Total steps: {total_steps}, Warmup steps: {CONFIG['warmup_steps']}")

    print("\n[5/6] Starting training...")
    best_accuracy = 0.0

    for epoch in range(epochs):
        print(f"\nEpoch {epoch + 1}/{epochs}")
        print("-" * 40)

        start_time = time.time()

        train_loss, train_acc = train_epoch(model, dataloader, optimizer, scheduler, DEVICE)
        eval_loss, eval_acc = evaluate(model, dataloader, DEVICE)

        epoch_time = time.time() - start_time

        print(f"  Train Loss: {train_loss:.4f}, Train Acc: {train_acc:.4f}")
        print(f"  Eval Loss: {eval_loss:.4f}, Eval Acc: {eval_acc:.4f}")
        print(f"  Time: {epoch_time:.2f}s")

        if eval_acc > best_accuracy:
            best_accuracy = eval_acc
            classifier.model = model
            classifier.save_model(model_save_path)
            print(f"  ✓ Best model saved (Acc: {best_accuracy:.4f})")

    print("\n[6/6] Training completed!")
    print(f"Best accuracy: {best_accuracy:.4f}")
    print(f"Model saved to: {model_save_path}")
    print("=" * 60)

    return classifier, best_accuracy

if __name__ == "__main__":
    train_model()
