package io.github.ahmedfrdk.awrad.core.data.azkar

import android.content.Context
import androidx.room.withTransaction
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.core.data.db.AwradDatabase
import io.github.ahmedfrdk.awrad.core.data.db.AzkarCategoryEntity
import io.github.ahmedfrdk.awrad.core.data.db.AzkarDao
import io.github.ahmedfrdk.awrad.core.data.db.AzkarItemEntity
import io.github.ahmedfrdk.awrad.core.data.db.AzkarProgressEntity
import io.github.ahmedfrdk.awrad.core.data.db.TasbeehPhraseEntity
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.domain.azkar.AzkarCategoryInfo
import io.github.ahmedfrdk.awrad.domain.azkar.AzkarItemInfo
import io.github.ahmedfrdk.awrad.domain.azkar.AzkarProgressLogic
import io.github.ahmedfrdk.awrad.domain.azkar.CustomAzkarDraftItem
import io.github.ahmedfrdk.awrad.domain.azkar.TasbeehPhraseInfo
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.time.LocalDate
import javax.inject.Inject
import javax.inject.Singleton

private val DEFAULT_TASBEEH_PHRASES = listOf(
    "سُبْحَانَ اللَّهِ" to 33,
    "الْحَمْدُ لِلَّهِ" to 33,
    "اللَّهُ أَكْبَرُ" to 34,
    "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ" to 100,
    "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ" to 100,
    "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ" to 100
)

@Singleton
class AzkarRepository @Inject constructor(
    @ApplicationContext private val context: Context,
    private val database: AwradDatabase,
    private val dao: AzkarDao,
    private val prefsDataStore: UserPreferencesDataStore
) {
    private val seedMutex = Mutex()
    @Volatile private var seeded = false

    suspend fun ensureSeeded() {
        if (seeded) return
        seedMutex.withLock {
            if (seeded) return
            withContext(Dispatchers.IO) {
                val categoryCount = dao.countBundledCategories()
                val tasbeehCount = dao.countTasbeehPhrases()
                if (categoryCount < 10 || tasbeehCount == 0) {
                    val parsed = if (categoryCount < 10) readBundledCategories() else emptyList()
                    database.withTransaction {
                        if (categoryCount < 10) {
                            parsed.forEachIndexed { idx, (cat, items) ->
                                val catId = dao.insertCategory(cat.copy(sortOrder = idx)).toInt()
                                dao.insertItems(items.map { it.copy(categoryId = catId) })
                            }
                        }
                        if (tasbeehCount == 0) {
                            dao.insertTasbeehPhrases(
                                DEFAULT_TASBEEH_PHRASES.mapIndexed { idx, (text, target) ->
                                    TasbeehPhraseEntity(
                                        text = text,
                                        targetCount = target,
                                        currentCount = 0,
                                        totalLifetimeCount = 0L,
                                        sortOrder = idx,
                                        isCustom = false
                                    )
                                }
                            )
                        }
                    }
                }
                seeded = true
            }
        }
    }

    fun observeCategories(): Flow<List<AzkarCategoryInfo>> =
        dao.observeCategoriesWithCount().map { rows ->
            rows.map {
                AzkarCategoryInfo(
                    id = it.id,
                    categoryKey = it.categoryKey,
                    title = it.title,
                    iconKey = it.iconKey,
                    periodKey = it.periodKey,
                    isCustom = it.isCustom,
                    itemCount = it.itemCount
                )
            }
        }

    suspend fun findCategoryIdByPeriod(periodKey: String): Int? = withContext(Dispatchers.IO) {
        ensureSeeded()
        dao.findCategoryByPeriod(periodKey)?.id
    }

    fun observeItems(categoryId: Int, dateIso: String): Flow<List<AzkarItemInfo>> =
        dao.observeItemsWithProgress(categoryId, dateIso).map { rows ->
            rows.map {
                AzkarItemInfo(
                    id = it.id,
                    categoryId = it.categoryId,
                    text = it.text,
                    targetCount = it.targetCount,
                    currentCount = it.currentCount,
                    benefit = it.benefit,
                    reference = it.reference,
                    hideCounter = it.hideCounter
                )
            }
        }

    suspend fun incrementItem(item: AzkarItemInfo, dateIso: String): Boolean =
        withContext(Dispatchers.IO) {
            if (item.hideCounter || item.isComplete) return@withContext false
            val next = AzkarProgressLogic.nextCount(item.currentCount, item.targetCount)
            dao.upsertProgress(AzkarProgressEntity(itemId = item.id, dateIso = dateIso, currentCount = next))

            val updatedRows = dao.getItemsWithProgress(item.categoryId, dateIso)
            val updatedItems = updatedRows.map {
                AzkarItemInfo(
                    id = it.id,
                    categoryId = it.categoryId,
                    text = it.text,
                    targetCount = it.targetCount,
                    currentCount = it.currentCount,
                    benefit = it.benefit,
                    reference = it.reference,
                    hideCounter = it.hideCounter
                )
            }
            val categoryDone = AzkarProgressLogic.isCategoryComplete(updatedItems)
            if (categoryDone && dateIso == LocalDate.now().toString()) {
                val category = dao.getCategoryById(item.categoryId)
                if (category != null && category.periodKey in setOf("MORNING", "EVENING", "SLEEP")) {
                    prefsDataStore.setAzkarPeriodCompleted(category.periodKey, dateIso, true)
                }
            }
            next >= item.targetCount
        }

    suspend fun resetCategory(categoryId: Int, dateIso: String) = withContext(Dispatchers.IO) {
        dao.resetCategoryProgress(categoryId, dateIso)
        val category = dao.getCategoryById(categoryId)
        if (category != null && category.periodKey in setOf("MORNING", "EVENING", "SLEEP")) {
            prefsDataStore.setAzkarPeriodCompleted(category.periodKey, dateIso, false)
        }
    }

    suspend fun createCustomCategory(title: String, items: List<CustomAzkarDraftItem>) =
        withContext(Dispatchers.IO) {
            val cleanTitle = title.trim()
            val validItems = items.filter { it.text.isNotBlank() }
            if (cleanTitle.isBlank() || validItems.isEmpty()) return@withContext
            database.withTransaction {
                val catId = dao.insertCategory(
                    AzkarCategoryEntity(
                        categoryKey = "custom_${System.currentTimeMillis()}",
                        title = cleanTitle,
                        iconKey = "BOOKMARK",
                        periodKey = "GENERAL",
                        isCustom = true,
                        sortOrder = 999
                    )
                ).toInt()
                dao.insertItems(
                    validItems.mapIndexed { idx, draft ->
                        AzkarItemEntity(
                            categoryId = catId,
                            sortOrder = idx,
                            text = draft.text.trim(),
                            targetCount = draft.targetCount.coerceIn(1, 1000),
                            benefit = "",
                            reference = "ذكر مخصص",
                            hideCounter = false
                        )
                    }
                )
            }
        }

    suspend fun deleteCustomCategory(categoryId: Int) = withContext(Dispatchers.IO) {
        dao.deleteCustomCategory(categoryId)
    }

    fun observeTasbeehPhrases(): Flow<List<TasbeehPhraseInfo>> =
        dao.observeTasbeehPhrases().map { rows ->
            rows.map {
                TasbeehPhraseInfo(
                    id = it.id,
                    text = it.text,
                    targetCount = it.targetCount,
                    currentCount = it.currentCount,
                    totalLifetimeCount = it.totalLifetimeCount,
                    isCustom = it.isCustom
                )
            }
        }

    suspend fun incrementTasbeeh(phrase: TasbeehPhraseInfo): Boolean = withContext(Dispatchers.IO) {
        val next = phrase.currentCount + 1
        val nextTotal = phrase.totalLifetimeCount + 1L
        dao.updateTasbeehCount(phrase.id, next, nextTotal)
        AzkarProgressLogic.reachedTasbeehCycle(next, phrase.targetCount)
    }

    suspend fun resetTasbeehSession(phraseId: Int) = withContext(Dispatchers.IO) {
        dao.resetTasbeehSession(phraseId)
    }

    suspend fun updateTasbeehTarget(phraseId: Int, target: Int) = withContext(Dispatchers.IO) {
        dao.updateTasbeehTarget(phraseId, target.coerceIn(1, 10_000))
    }

    suspend fun addCustomTasbeehPhrase(text: String, targetCount: Int): Int =
        withContext(Dispatchers.IO) {
            val clean = text.trim()
            if (clean.isBlank()) return@withContext -1
            dao.insertTasbeehPhrase(
                TasbeehPhraseEntity(
                    text = clean,
                    targetCount = targetCount.coerceIn(1, 10_000),
                    currentCount = 0,
                    totalLifetimeCount = 0L,
                    sortOrder = 999,
                    isCustom = true
                )
            ).toInt()
        }

    suspend fun deleteCustomTasbeehPhrase(phraseId: Int) = withContext(Dispatchers.IO) {
        dao.deleteCustomTasbeehPhrase(phraseId)
    }

    private fun readBundledCategories(): List<Pair<AzkarCategoryEntity, List<AzkarItemEntity>>> {
        val raw = context.assets.open("azkar_hisn.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
        val root = JSONObject(raw)
        val arr = root.getJSONArray("categories")
        return List(arr.length()) { i ->
            val obj = arr.getJSONObject(i)
            val category = AzkarCategoryEntity(
                categoryKey = obj.getString("key"),
                title = obj.getString("title"),
                iconKey = obj.getString("iconKey"),
                periodKey = obj.getString("periodKey"),
                isCustom = false,
                sortOrder = i
            )
            val itemsArr = obj.getJSONArray("items")
            val items = List(itemsArr.length()) { j ->
                val it = itemsArr.getJSONObject(j)
                AzkarItemEntity(
                    categoryId = 0,
                    sortOrder = it.getInt("sortOrder"),
                    text = it.getString("text"),
                    targetCount = it.getInt("targetCount"),
                    benefit = it.getString("benefit"),
                    reference = it.getString("reference"),
                    hideCounter = it.getBoolean("hideCounter")
                )
            }
            category to items
        }
    }
}
