package io.github.ahmedfrdk.awrad.core.data.db

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "azkar_categories",
    indices = [Index(value = ["categoryKey"], unique = true)]
)
data class AzkarCategoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val categoryKey: String,
    val title: String,
    val iconKey: String,
    val periodKey: String,
    val isCustom: Boolean,
    val sortOrder: Int
)

@Entity(
    tableName = "azkar_items",
    foreignKeys = [
        ForeignKey(
            entity = AzkarCategoryEntity::class,
            parentColumns = ["id"],
            childColumns = ["categoryId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["categoryId"])]
)
data class AzkarItemEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val categoryId: Int,
    val sortOrder: Int,
    val text: String,
    val targetCount: Int,
    val benefit: String,
    val reference: String,
    val hideCounter: Boolean
)

@Entity(
    tableName = "azkar_progress",
    primaryKeys = ["itemId", "dateIso"],
    foreignKeys = [
        ForeignKey(
            entity = AzkarItemEntity::class,
            parentColumns = ["id"],
            childColumns = ["itemId"],
            onDelete = ForeignKey.CASCADE
        )
    ]
)
data class AzkarProgressEntity(
    val itemId: Int,
    val dateIso: String,
    val currentCount: Int
)

@Entity(tableName = "tasbeeh_phrases")
data class TasbeehPhraseEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val text: String,
    val targetCount: Int,
    val currentCount: Int,
    val totalLifetimeCount: Long,
    val sortOrder: Int,
    val isCustom: Boolean
)
