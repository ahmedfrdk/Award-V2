package io.github.ahmedfrdk.awrad.domain.azkar

data class AzkarCategoryInfo(
    val id: Int,
    val categoryKey: String,
    val title: String,
    val iconKey: String,
    val periodKey: String,
    val isCustom: Boolean,
    val itemCount: Int
)

data class AzkarItemInfo(
    val id: Int,
    val categoryId: Int,
    val text: String,
    val targetCount: Int,
    val currentCount: Int,
    val benefit: String,
    val reference: String,
    val hideCounter: Boolean
) {
    val isComplete: Boolean
        get() = AzkarProgressLogic.isItemComplete(currentCount, targetCount, hideCounter)

    val remaining: Int
        get() = (targetCount - currentCount).coerceAtLeast(0)
}

data class TasbeehPhraseInfo(
    val id: Int,
    val text: String,
    val targetCount: Int,
    val currentCount: Int,
    val totalLifetimeCount: Long,
    val isCustom: Boolean
) {
    val progressRatio: Float
        get() = if (targetCount <= 0) 0f else (currentCount.toFloat() / targetCount.toFloat()).coerceIn(0f, 1f)
}

data class CustomAzkarDraftItem(
    val text: String,
    val targetCount: Int
)
