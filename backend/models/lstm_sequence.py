"""
INDRA â€” LSTM Sequence Analyzer (Phase 2)
Models temporal ORDER of user events for sequence-level anomaly detection.
Implement only after Autoencoder and XGBoost are stable.
"""

import torch
import torch.nn as nn
import numpy as np
import os
from utils.logger import get_logger

logger = get_logger(__name__)

DEFAULT_MODEL_PATH = os.path.join(os.path.dirname(__file__), "saved", "lstm_sequence.pt")

# Sequence length for LSTM input
SEQUENCE_LENGTH = 50


class SequenceAnomalyLSTM(nn.Module):
    """
    LSTM model for detecting anomalous event sequences.
    Trained on normal action sequences â†’ anomalous sequences yield high loss.
    """

    def __init__(self, vocab_size: int, embedding_dim: int = 16, hidden_dim: int = 32):
        super().__init__()
        self.embedding = nn.Embedding(vocab_size, embedding_dim)
        self.lstm = nn.LSTM(embedding_dim, hidden_dim, batch_first=True)
        self.fc = nn.Linear(hidden_dim, vocab_size)

    def forward(self, x):
        embedded = self.embedding(x)
        lstm_out, _ = self.lstm(embedded)
        output = self.fc(lstm_out)
        return output


def train_lstm(
    sequences: np.ndarray,
    vocab_size: int,
    epochs: int = 30,
    batch_size: int = 32,
    save_path: str = DEFAULT_MODEL_PATH,
) -> SequenceAnomalyLSTM:
    """Train LSTM on normal user action sequences."""
    # TODO: Implement Phase 2
    logger.info("LSTM training â€” Phase 2 placeholder")
    pass


def score_sequence(model: SequenceAnomalyLSTM, sequence: np.ndarray) -> float:
    """Score a single action sequence for anomaly probability."""
    # TODO: Implement Phase 2
    logger.info("LSTM scoring â€” Phase 2 placeholder")
    return 0.0
