package io.github.ahmedfrdk.awrad.core.data.db

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "custom_reminders")
data class CustomReminderEntity(
    @PrimaryKey val id: Int,
    val title: String,
    val hour: Int,
    val minute: Int,
    val repeatDaily: Boolean,
    val isEnabled: Boolean,
    val payload: String
)

@Entity(tableName = "scheduled_alarms")
data class ScheduledAlarmEntity(
    @PrimaryKey val requestCode: Int,
    val triggerAtMillis: Long,
    val kind: String,
    val title: String,
    val body: String,
    val prayerKey: String?,
    val reminderId: Int?,
    val payload: String
)

@Dao
interface CustomReminderDao {
    @Query("SELECT * FROM custom_reminders ORDER BY hour ASC, minute ASC, id ASC")
    fun observeAll(): Flow<List<CustomReminderEntity>>

    @Query("SELECT * FROM custom_reminders ORDER BY hour ASC, minute ASC, id ASC")
    suspend fun getAll(): List<CustomReminderEntity>

    @Upsert
    suspend fun upsert(entity: CustomReminderEntity)

    @Query("DELETE FROM custom_reminders WHERE id = :id")
    suspend fun deleteById(id: Int)

    @Query("UPDATE custom_reminders SET isEnabled = :enabled WHERE id = :id")
    suspend fun setEnabled(id: Int, enabled: Boolean)
}

@Dao
interface ScheduledAlarmDao {
    @Query("SELECT * FROM scheduled_alarms ORDER BY triggerAtMillis ASC")
    suspend fun getAll(): List<ScheduledAlarmEntity>

    @Query("DELETE FROM scheduled_alarms")
    suspend fun clearAll()

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<ScheduledAlarmEntity>)
}

@Database(
    entities = [
        CustomReminderEntity::class,
        ScheduledAlarmEntity::class,
        SurahEntity::class,
        AyahEntity::class,
        AyahFtsEntity::class,
        TafsirEntity::class,
        QuranBookmarkEntity::class,
        QuranHighlightEntity::class,
        AzkarCategoryEntity::class,
        AzkarItemEntity::class,
        AzkarProgressEntity::class,
        TasbeehPhraseEntity::class,
        HadithBookEntity::class,
        HadithChapterEntity::class,
        HadithEntity::class,
        HadithFtsEntity::class,
        HadithFavoriteEntity::class
    ],
    version = 4,
    exportSchema = true
)
abstract class AwradDatabase : RoomDatabase() {
    abstract fun customReminderDao(): CustomReminderDao
    abstract fun scheduledAlarmDao(): ScheduledAlarmDao
    abstract fun quranDao(): QuranDao
    abstract fun azkarDao(): AzkarDao
    abstract fun hadithDao(): HadithDao
}
