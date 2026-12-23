package io.github.ahmedfrdk.awrad.core.data.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Dao
interface AzkarDao {

    @Query("SELECT COUNT(*) FROM azkar_categories WHERE isCustom = 0")
    suspend fun countBundledCategories(): Int

    @Query("SELECT COUNT(*) FROM tasbeeh_phrases")
    suspend fun countTasbeehPhrases(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertCategory(category: AzkarCategoryEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertItems(items: List<AzkarItemEntity>)

    @Query(
        """
        SELECT c.id, c.categoryKey, c.title, c.iconKey, c.periodKey, c.isCustom, c.sortOrder,
               COUNT(i.id) AS itemCount
        FROM azkar_categories c
        LEFT JOIN azkar_items i ON i.categoryId = c.id
        GROUP BY c.id
        ORDER BY c.isCustom ASC, c.sortOrder ASC, c.id ASC
        """
    )
    fun observeCategoriesWithCount(): Flow<List<AzkarCategoryWithCountRow>>

    @Query("SELECT * FROM azkar_categories WHERE periodKey = :periodKey AND isCustom = 0 LIMIT 1")
    suspend fun findCategoryByPeriod(periodKey: String): AzkarCategoryEntity?

    @Query("SELECT * FROM azkar_categories WHERE id = :categoryId LIMIT 1")
    suspend fun getCategoryById(categoryId: Int): AzkarCategoryEntity?

    @Query("DELETE FROM azkar_categories WHERE id = :categoryId AND isCustom = 1")
    suspend fun deleteCustomCategory(categoryId: Int)

    @Query(
        """
        SELECT i.id, i.categoryId, i.sortOrder, i.text, i.targetCount, i.benefit, i.reference, i.hideCounter,
               COALESCE(p.currentCount, 0) AS currentCount
        FROM azkar_items i
        LEFT JOIN azkar_progress p ON p.itemId = i.id AND p.dateIso = :dateIso
        WHERE i.categoryId = :categoryId
        ORDER BY i.sortOrder ASC, i.id ASC
        """
    )
    fun observeItemsWithProgress(categoryId: Int, dateIso: String): Flow<List<AzkarItemWithProgressRow>>

    @Query(
        """
        SELECT i.id, i.categoryId, i.sortOrder, i.text, i.targetCount, i.benefit, i.reference, i.hideCounter,
               COALESCE(p.currentCount, 0) AS currentCount
        FROM azkar_items i
        LEFT JOIN azkar_progress p ON p.itemId = i.id AND p.dateIso = :dateIso
        WHERE i.categoryId = :categoryId
        ORDER BY i.sortOrder ASC, i.id ASC
        """
    )
    suspend fun getItemsWithProgress(categoryId: Int, dateIso: String): List<AzkarItemWithProgressRow>

    @Upsert
    suspend fun upsertProgress(progress: AzkarProgressEntity)

    @Query(
        """
        DELETE FROM azkar_progress
        WHERE dateIso = :dateIso AND itemId IN (SELECT id FROM azkar_items WHERE categoryId = :categoryId)
        """
    )
    suspend fun resetCategoryProgress(categoryId: Int, dateIso: String)

    // Tasbeeh
    @Query("SELECT * FROM tasbeeh_phrases ORDER BY isCustom ASC, sortOrder ASC, id ASC")
    fun observeTasbeehPhrases(): Flow<List<TasbeehPhraseEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTasbeehPhrases(items: List<TasbeehPhraseEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTasbeehPhrase(item: TasbeehPhraseEntity): Long

    @Query("UPDATE tasbeeh_phrases SET currentCount = :current, totalLifetimeCount = :total WHERE id = :id")
    suspend fun updateTasbeehCount(id: Int, current: Int, total: Long)

    @Query("UPDATE tasbeeh_phrases SET currentCount = 0 WHERE id = :id")
    suspend fun resetTasbeehSession(id: Int)

    @Query("UPDATE tasbeeh_phrases SET targetCount = :target WHERE id = :id")
    suspend fun updateTasbeehTarget(id: Int, target: Int)

    @Query("DELETE FROM tasbeeh_phrases WHERE id = :id AND isCustom = 1")
    suspend fun deleteCustomTasbeehPhrase(id: Int)
}

data class AzkarCategoryWithCountRow(
    val id: Int,
    val categoryKey: String,
    val title: String,
    val iconKey: String,
    val periodKey: String,
    val isCustom: Boolean,
    val sortOrder: Int,
    val itemCount: Int
)

data class AzkarItemWithProgressRow(
    val id: Int,
    val categoryId: Int,
    val sortOrder: Int,
    val text: String,
    val targetCount: Int,
    val benefit: String,
    val reference: String,
    val hideCounter: Boolean,
    val currentCount: Int
)
