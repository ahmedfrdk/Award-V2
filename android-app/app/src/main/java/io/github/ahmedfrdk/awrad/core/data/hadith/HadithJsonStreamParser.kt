package io.github.ahmedfrdk.awrad.core.data.hadith

import android.util.JsonReader
import android.util.JsonToken
import io.github.ahmedfrdk.awrad.core.data.db.HadithChapterEntity
import io.github.ahmedfrdk.awrad.core.data.db.HadithEntity
import io.github.ahmedfrdk.awrad.domain.hadith.HadithHelper
import java.io.BufferedReader
import java.io.File
import java.io.FileInputStream
import java.io.InputStreamReader
import javax.inject.Inject
import javax.inject.Singleton

data class ParsedHadithBookSummary(
    val title: String,
    val chapters: List<HadithChapterEntity>,
    val hadithCount: Int
)

/**
 * Memory-safe streaming JSON parser for AhmedBaset/hadith-json files.
 * Keeps heap flat even for very large collections (e.g., Musnad Ahmad)
 * by emitting batches of 500 HadithEntity rows directly into Room.
 * Hadith Arabic text is stored verbatim without mutation.
 */
@Singleton
class HadithJsonStreamParser @Inject constructor() {

    suspend fun parseAndEmit(
        file: File,
        bookId: String,
        fallbackTitle: String,
        batchSize: Int = 500,
        onHadithBatch: suspend (List<HadithEntity>, totalParsedSoFar: Int) -> Unit
    ): ParsedHadithBookSummary {
        var resolvedTitle: String? = null
        val chapterTitles = LinkedHashMap<Int, String>()
        val chapterCounts = HashMap<Int, Int>()
        val batch = ArrayList<HadithEntity>(batchSize)
        var totalParsed = 0

        FileInputStream(file).use { fis ->
            val buffered = BufferedReader(InputStreamReader(fis, Charsets.UTF_8), 32 * 1024)
            // Strip optional UTF-8 BOM without mutating content.
            buffered.mark(1)
            val firstChar = buffered.read()
            if (firstChar != -1 && firstChar != 0xFEFF) {
                buffered.reset()
            }

            JsonReader(buffered).use { reader ->
                reader.beginObject()
                while (reader.hasNext()) {
                    when (reader.nextName()) {
                        "metadata" -> {
                            resolvedTitle = readMetadataArabicTitle(reader) ?: resolvedTitle
                        }
                        "chapters" -> {
                            readChaptersArray(reader, chapterTitles)
                        }
                        "hadiths" -> {
                            totalParsed = readHadithsArray(
                                reader = reader,
                                bookId = bookId,
                                batch = batch,
                                batchSize = batchSize,
                                chapterCounts = chapterCounts,
                                startingTotal = totalParsed,
                                onHadithBatch = onHadithBatch
                            )
                        }
                        else -> reader.skipValue()
                    }
                }
                reader.endObject()
            }
        }

        if (batch.isNotEmpty()) {
            onHadithBatch(batch.toList(), totalParsed)
            batch.clear()
        }

        if (totalParsed == 0) {
            throw IllegalStateException("لم يتم العثور على أحاديث صالحة داخل ملف الكتاب.")
        }

        val allChapterIds = (chapterTitles.keys + chapterCounts.keys).toSortedSet()
        val chapters = allChapterIds.map { chapterNum ->
            HadithChapterEntity(
                bookId = bookId,
                chapterNumber = chapterNum,
                title = chapterTitles[chapterNum]?.takeIf { it.isNotBlank() } ?: "أحاديث الكتاب",
                hadithCount = chapterCounts[chapterNum] ?: 0
            )
        }

        return ParsedHadithBookSummary(
            title = resolvedTitle?.takeIf { it.isNotBlank() } ?: fallbackTitle,
            chapters = chapters,
            hadithCount = totalParsed
        )
    }

    private fun readMetadataArabicTitle(reader: JsonReader): String? {
        if (reader.peek() != JsonToken.BEGIN_OBJECT) {
            reader.skipValue()
            return null
        }
        var title: String? = null
        reader.beginObject()
        while (reader.hasNext()) {
            if (reader.nextName() == "arabic" && reader.peek() == JsonToken.BEGIN_OBJECT) {
                reader.beginObject()
                while (reader.hasNext()) {
                    if (reader.nextName() == "title") {
                        title = reader.nextStringOrNull()
                    } else {
                        reader.skipValue()
                    }
                }
                reader.endObject()
            } else {
                reader.skipValue()
            }
        }
        reader.endObject()
        return title
    }

    private fun readChaptersArray(
        reader: JsonReader,
        target: MutableMap<Int, String>
    ) {
        if (reader.peek() != JsonToken.BEGIN_ARRAY) {
            reader.skipValue()
            return
        }
        reader.beginArray()
        while (reader.hasNext()) {
            if (reader.peek() != JsonToken.BEGIN_OBJECT) {
                reader.skipValue()
                continue
            }
            var id = 0
            var title: String? = null
            reader.beginObject()
            while (reader.hasNext()) {
                when (reader.nextName()) {
                    "id" -> id = reader.nextIntOrDefault(0)
                    "arabic" -> title = reader.nextStringOrNull()
                    else -> reader.skipValue()
                }
            }
            reader.endObject()
            if (!title.isNullOrBlank()) {
                target[id] = title.trim()
            }
        }
        reader.endArray()
    }

    private suspend fun readHadithsArray(
        reader: JsonReader,
        bookId: String,
        batch: MutableList<HadithEntity>,
        batchSize: Int,
        chapterCounts: MutableMap<Int, Int>,
        startingTotal: Int,
        onHadithBatch: suspend (List<HadithEntity>, totalParsedSoFar: Int) -> Unit
    ): Int {
        if (reader.peek() != JsonToken.BEGIN_ARRAY) {
            reader.skipValue()
            return startingTotal
        }
        var total = startingTotal
        reader.beginArray()
        while (reader.hasNext()) {
            if (reader.peek() != JsonToken.BEGIN_OBJECT) {
                reader.skipValue()
                continue
            }
            var rawId = 0
            var idInBook = 0
            var chapterId = 0
            var arabic: String? = null

            reader.beginObject()
            while (reader.hasNext()) {
                when (reader.nextName()) {
                    "id" -> rawId = reader.nextIntOrDefault(0)
                    "idInBook" -> idInBook = reader.nextIntOrDefault(0)
                    "chapterId" -> chapterId = reader.nextIntOrDefault(0)
                    "arabic" -> arabic = reader.nextStringOrNull()
                    else -> reader.skipValue()
                }
            }
            reader.endObject()

            val text = arabic ?: continue
            if (text.isBlank()) continue

            val number = if (idInBook > 0) idInBook else rawId
            batch.add(
                HadithEntity(
                    bookId = bookId,
                    chapterNumber = chapterId,
                    hadithNumber = number,
                    textArabic = text,
                    textNormalized = HadithHelper.normalizeForSearch(text)
                )
            )
            chapterCounts[chapterId] = (chapterCounts[chapterId] ?: 0) + 1
            total++

            if (batch.size >= batchSize) {
                onHadithBatch(batch.toList(), total)
                batch.clear()
            }
        }
        reader.endArray()
        return total
    }

    private fun JsonReader.nextStringOrNull(): String? = when (peek()) {
        JsonToken.NULL -> {
            nextNull()
            null
        }
        JsonToken.STRING -> nextString()
        else -> {
            skipValue()
            null
        }
    }

    private fun JsonReader.nextIntOrDefault(default: Int): Int = when (peek()) {
        JsonToken.NULL -> {
            nextNull()
            default
        }
        JsonToken.NUMBER -> nextInt()
        JsonToken.STRING -> nextString().toIntOrNull() ?: default
        else -> {
            skipValue()
            default
        }
    }
}
