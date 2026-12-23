package io.github.ahmedfrdk.awrad.feature.hadith

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.domain.hadith.HadithFavoriteInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithHelper
import io.github.ahmedfrdk.awrad.ui.theme.AmiriFont

@Composable
internal fun FavoritesTab(
    favorites: List<HadithFavoriteInfo>,
    onEditNote: (HadithFavoriteInfo) -> Unit,
    onRemove: (String, Int) -> Unit,
    onCopy: (HadithFavoriteInfo) -> Unit,
    onShare: (HadithFavoriteInfo) -> Unit
) {
    if (favorites.isEmpty()) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(28.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = Icons.Rounded.Favorite,
                contentDescription = null,
                modifier = Modifier.size(56.dp),
                tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.4f)
            )
            Spacer(modifier = Modifier.height(12.dp))
            Text(
                text = "لا توجد أحاديث مفضلة بعد",
                style = MaterialTheme.typography.titleMedium
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "اضغط على أيقونة القلب بجانب أي حديث لحفظه هنا مع ملاحظاتك حتى لو حذفت الكتاب لاحقاً.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        items(favorites, key = { HadithHelper.favoriteKey(it.bookId, it.hadithNumber) }) { fav ->
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "${fav.bookTitle} • رقم ${fav.hadithNumber}",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary
                    )
                    if (fav.chapterTitle.isNotBlank() && fav.chapterTitle != "أحاديث الكتاب") {
                        Text(
                            text = fav.chapterTitle,
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = fav.textArabic,
                        fontFamily = AmiriFont,
                        fontSize = 19.sp,
                        lineHeight = 34.sp,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    if (fav.note.isNotBlank()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = fav.note,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.padding(10.dp)
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End
                    ) {
                        IconButton(onClick = { onEditNote(fav) }) {
                            Icon(Icons.Rounded.EditNote, contentDescription = "إضافة أو تعديل ملاحظة")
                        }
                        IconButton(onClick = { onCopy(fav) }) {
                            Icon(Icons.Rounded.ContentCopy, contentDescription = "نسخ الحديث")
                        }
                        IconButton(onClick = { onShare(fav) }) {
                            Icon(Icons.Rounded.Share, contentDescription = "مشاركة الحديث")
                        }
                        IconButton(onClick = { onRemove(fav.bookId, fav.hadithNumber) }) {
                            Icon(
                                Icons.Rounded.Favorite,
                                contentDescription = "إزالة من المفضلة",
                                tint = MaterialTheme.colorScheme.error
                            )
                        }
                    }
                }
            }
        }
    }
}

internal fun copyHadith(
    context: Context,
    bookTitle: String,
    chapterTitle: String,
    hadithNumber: Int,
    textArabic: String
) {
    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    val formatted = HadithHelper.formatShareText(bookTitle, chapterTitle, hadithNumber, textArabic)
    cm.setPrimaryClip(ClipData.newPlainText("حديث شريف", formatted))
}

internal fun shareHadith(
    context: Context,
    bookTitle: String,
    chapterTitle: String,
    hadithNumber: Int,
    textArabic: String
) {
    val formatted = HadithHelper.formatShareText(bookTitle, chapterTitle, hadithNumber, textArabic)
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_TEXT, formatted)
    }
    context.startActivity(Intent.createChooser(intent, "مشاركة الحديث"))
}
