package io.github.ahmedfrdk.awrad.feature.settings

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import io.github.ahmedfrdk.awrad.BuildConfig
import io.github.ahmedfrdk.awrad.core.model.ContentSources

private const val SUPPORT_EMAIL = "xrsahm464@gmail.com"
private const val SUPPORT_SUBJECT = "رسالة من تطبيق أوراد"

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SourcesSheet(onDismiss: () -> Unit) {
    val context = LocalContext.current
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 520.dp)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("مصادر المحتوى والتراخيص", style = MaterialTheme.typography.titleLarge)
            Text(
                "نلتزم بنقل النصوص الشرعية كما وردت من مصادرها الموثوقة دون تعديل أو تلخيص.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            HorizontalDivider()
            ContentSources.items.forEach { src ->
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 2.dp),
                    verticalArrangement = Arrangement.spacedBy(3.dp)
                ) {
                    Text(src.title, style = MaterialTheme.typography.titleMedium)
                    Text(src.sourceName, style = MaterialTheme.typography.bodyLarge)
                    Text(
                        src.licenseOrNote,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (!src.url.isNullOrBlank()) {
                        Text(
                            text = src.url,
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier
                                .clickable { openUrlSafe(context, src.url) }
                                .padding(vertical = 4.dp)
                        )
                    }
                }
                HorizontalDivider()
            }
        }
    }
}

@Composable
fun ContactDialog(onDismiss: () -> Unit) {
    val context = LocalContext.current
    var launchFailed by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("تواصل معنا") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "للاقتراحات أو الإبلاغ عن أي ملاحظة في المواقيت أو المحتوى، يسعدنا تواصلك عبر البريد الإلكتروني:",
                    style = MaterialTheme.typography.bodyLarge
                )
                Text(
                    text = SUPPORT_EMAIL,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary
                )
                if (launchFailed) {
                    Text(
                        text = "تعذر فتح تطبيق بريد على هذا الجهاز. يمكنك مراسلتنا يدوياً على العنوان أعلاه.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.error
                    )
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val sent = sendSupportEmail(context)
                    if (sent) {
                        onDismiss()
                    } else {
                        launchFailed = true
                    }
                }
            ) {
                Text("إرسال بريد")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("إغلاق") }
        }
    )
}

@Composable
fun AboutDialog(onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("عن تطبيق أوراد") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "أوراد — رفيقك اليومي الهادئ للقرآن الكريم والتفسير والأذكار والحديث ومواقيت الصلاة.",
                    style = MaterialTheme.typography.bodyLarge
                )
                Text(
                    "تطبيق خالٍ من الإعلانات والتتبع، يعمل دون اتصال بعد تجهيز المحتوى، ويحترم خصوصيتك.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "الإصدار: ${BuildConfig.VERSION_NAME}",
                    style = MaterialTheme.typography.labelLarge
                )
                Text(
                    text = "المعرّف: ${BuildConfig.APPLICATION_ID}",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("حسناً") }
        }
    )
}

private fun sendSupportEmail(context: Context): Boolean {
    val mailto = Uri.parse(
        "mailto:$SUPPORT_EMAIL?subject=${Uri.encode(SUPPORT_SUBJECT)}"
    )
    val intent = Intent(Intent.ACTION_SENDTO, mailto).apply {
        putExtra(Intent.EXTRA_EMAIL, arrayOf(SUPPORT_EMAIL))
        putExtra(Intent.EXTRA_SUBJECT, SUPPORT_SUBJECT)
    }
    return runCatching {
        context.startActivity(intent)
        true
    }.getOrDefault(false)
}

private fun openUrlSafe(context: Context, url: String) {
    runCatching {
        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
    }
}
