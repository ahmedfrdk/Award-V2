package io.github.ahmedfrdk.awrad.domain.azkar

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AzkarProgressLogicTest {

    private fun item(id: Int, current: Int, target: Int, hideCounter: Boolean = false) = AzkarItemInfo(
        id = id,
        categoryId = 1,
        text = "ذكر $id",
        targetCount = target,
        currentCount = current,
        benefit = "",
        reference = "حصن المسلم",
        hideCounter = hideCounter
    )

    @Test
    fun isItemComplete_respectsHideCounterAndTarget() {
        assertFalse(AzkarProgressLogic.isItemComplete(currentCount = 5, targetCount = 1, hideCounter = true))
        assertFalse(AzkarProgressLogic.isItemComplete(currentCount = 2, targetCount = 3, hideCounter = false))
        assertTrue(AzkarProgressLogic.isItemComplete(currentCount = 3, targetCount = 3, hideCounter = false))
        assertTrue(AzkarProgressLogic.isItemComplete(currentCount = 4, targetCount = 3, hideCounter = false))
    }

    @Test
    fun nextCount_clampsCleanlyAtTarget() {
        assertEquals(1, AzkarProgressLogic.nextCount(0, 3))
        assertEquals(3, AzkarProgressLogic.nextCount(2, 3))
        assertEquals(3, AzkarProgressLogic.nextCount(3, 3))
        assertEquals(1, AzkarProgressLogic.nextCount(-2, 0))
    }

    @Test
    fun categoryCompletionRatio_ignoresNonCountableItems() {
        val items = listOf(
            item(1, current = 3, target = 3),
            item(2, current = 0, target = 3),
            item(3, current = 0, target = 1, hideCounter = true)
        )
        assertEquals(2, AzkarProgressLogic.countableCount(items))
        assertEquals(1, AzkarProgressLogic.completedCount(items))
        assertEquals(0.5f, AzkarProgressLogic.categoryCompletionRatio(items), 0.001f)
        assertFalse(AzkarProgressLogic.isCategoryComplete(items))

        val allDone = listOf(
            item(1, current = 3, target = 3),
            item(2, current = 7, target = 7),
            item(3, current = 0, target = 1, hideCounter = true)
        )
        assertEquals(1f, AzkarProgressLogic.categoryCompletionRatio(allDone), 0.001f)
        assertTrue(AzkarProgressLogic.isCategoryComplete(allDone))
    }

    @Test
    fun reachedTasbeehCycle_detectsMultiplesOfTarget() {
        assertFalse(AzkarProgressLogic.reachedTasbeehCycle(0, 33))
        assertFalse(AzkarProgressLogic.reachedTasbeehCycle(32, 33))
        assertTrue(AzkarProgressLogic.reachedTasbeehCycle(33, 33))
        assertTrue(AzkarProgressLogic.reachedTasbeehCycle(66, 33))
        assertFalse(AzkarProgressLogic.reachedTasbeehCycle(34, 33))
    }
}
