package io.github.ahmedfrdk.awrad.domain.azkar

object AzkarProgressLogic {

    fun isItemComplete(currentCount: Int, targetCount: Int, hideCounter: Boolean): Boolean {
        if (hideCounter) return false
        return currentCount >= targetCount.coerceAtLeast(1)
    }

    fun nextCount(currentCount: Int, targetCount: Int): Int {
        val safeTarget = targetCount.coerceAtLeast(1)
        return (currentCount.coerceAtLeast(0) + 1).coerceAtMost(safeTarget)
    }

    fun categoryCompletionRatio(items: List<AzkarItemInfo>): Float {
        val countable = items.filter { !it.hideCounter }
        if (countable.isEmpty()) return 0f
        val completed = countable.count { it.isComplete }
        return (completed.toFloat() / countable.size.toFloat()).coerceIn(0f, 1f)
    }

    fun isCategoryComplete(items: List<AzkarItemInfo>): Boolean {
        val countable = items.filter { !it.hideCounter }
        if (countable.isEmpty()) return false
        return countable.all { it.isComplete }
    }

    fun completedCount(items: List<AzkarItemInfo>): Int =
        items.count { !it.hideCounter && it.isComplete }

    fun countableCount(items: List<AzkarItemInfo>): Int =
        items.count { !it.hideCounter }

    /**
     * Returns true when a tasbeeh press reaches an exact multiple of the target count.
     */
    fun reachedTasbeehCycle(newCount: Int, targetCount: Int): Boolean {
        val safeTarget = targetCount.coerceAtLeast(1)
        return newCount > 0 && newCount % safeTarget == 0
    }
}
