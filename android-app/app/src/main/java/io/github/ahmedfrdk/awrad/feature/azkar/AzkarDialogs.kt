package io.github.ahmedfrdk.awrad.feature.azkar

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import io.github.ahmedfrdk.awrad.domain.azkar.CustomAzkarDraftItem

@Composable
fun CreateCustomAzkarDialog(
    onSave: (title: String, items: List<CustomAzkarDraftItem>) -> Unit,
    onDismiss: () -> Unit
) {
    var title by remember { mutableStateOf("") }
    var text by remember { mutableStateOf("") }
    var target by remember { mutableIntStateOf(33) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("إضافة ذكر مخصص") },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("اسم القسم (مثال: أورادي الخاصة)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = text,
                    onValueChange = { text = it },
                    label = { Text("نص الذكر أو الدعاء") },
                    minLines = 3,
                    maxLines = 5,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("عدد التكرار", style = MaterialTheme.typography.titleMedium)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { if (target > 1) target -= 1 }) {
                            Icon(Icons.Rounded.Remove, contentDescription = "إنقاص")
                        }
                        Text(target.toString(), style = MaterialTheme.typography.titleMedium)
                        IconButton(onClick = { if (target < 1000) target += 1 }) {
                            Icon(Icons.Rounded.Add, contentDescription = "زيادة")
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                enabled = title.isNotBlank() && text.isNotBlank(),
                onClick = {
                    onSave(title, listOf(CustomAzkarDraftItem(text, target)))
                }
            ) { Text("حفظ") }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("إلغاء") }
        }
    )
}

@Composable
fun AddTasbeehPhraseDialog(
    onSave: (text: String, target: Int) -> Unit,
    onDismiss: () -> Unit
) {
    var phrase by remember { mutableStateOf("") }
    var target by remember { mutableIntStateOf(33) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("إضافة عبارة تسبيح") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = phrase,
                    onValueChange = { phrase = it },
                    label = { Text("العبارة") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("الهدف", style = MaterialTheme.typography.titleMedium)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { if (target > 1) target -= 1 }) {
                            Icon(Icons.Rounded.Remove, contentDescription = "إنقاص")
                        }
                        Text(target.toString(), style = MaterialTheme.typography.titleMedium)
                        IconButton(onClick = { if (target < 1000) target += 1 }) {
                            Icon(Icons.Rounded.Add, contentDescription = "زيادة")
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                enabled = phrase.isNotBlank(),
                onClick = { onSave(phrase, target) }
            ) { Text("إضافة") }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("إلغاء") }
        }
    )
}
