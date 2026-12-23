package io.github.ahmedfrdk.awrad.feature.prayer

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.core.alarm.AdhanPlaybackService
import io.github.ahmedfrdk.awrad.domain.prayer.HijriDateFormatter
import io.github.ahmedfrdk.awrad.domain.prayer.ThemeMode
import io.github.ahmedfrdk.awrad.ui.theme.AlarmDeepGreen
import io.github.ahmedfrdk.awrad.ui.theme.AlarmGold
import io.github.ahmedfrdk.awrad.ui.theme.AlarmStopRed
import io.github.ahmedfrdk.awrad.ui.theme.AwradTheme
import kotlinx.coroutines.delay
import java.time.Instant
import java.time.ZoneId

class FullScreenAlarmActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
            )
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val prayerName = intent.getStringExtra(EXTRA_PRAYER_NAME).orEmpty().ifBlank { "الصلاة" }
        val isTest = intent.getBooleanExtra(EXTRA_IS_TEST, false)

        setContent {
            AwradTheme(themeMode = ThemeMode.DARK) {
                FullScreenAlarmContent(
                    prayerName = prayerName,
                    isTest = isTest,
                    onStop = {
                        stopService(
                            Intent(this, AdhanPlaybackService::class.java).apply {
                                action = AdhanPlaybackService.ACTION_STOP_ADHAN
                            }
                        )
                        finishAndRemoveTask()
                    }
                )
            }
        }
    }

    companion object {
        const val EXTRA_PRAYER_NAME = "extra_prayer_name"
        const val EXTRA_IS_TEST = "extra_is_test"
    }
}

@Composable
private fun FullScreenAlarmContent(
    prayerName: String,
    isTest: Boolean,
    onStop: () -> Unit
) {
    var clockText by remember {
        mutableStateOf(HijriDateFormatter.formatTime12Arabic(Instant.now(), ZoneId.systemDefault()))
    }

    LaunchedEffect(Unit) {
        while (true) {
            clockText = HijriDateFormatter.formatTime12Arabic(Instant.now(), ZoneId.systemDefault())
            delay(10_000L)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AlarmDeepGreen)
            .padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text(
            text = clockText,
            style = MaterialTheme.typography.headlineMedium,
            color = Color.White.copy(alpha = 0.78f)
        )

        Spacer(modifier = Modifier.height(48.dp))

        Text(
            text = if (isTest) "تشغيل تجريبي" else "حان الآن موعد",
            style = MaterialTheme.typography.headlineMedium,
            color = Color.White
        )

        Spacer(modifier = Modifier.height(16.dp))

        Text(
            text = prayerName,
            style = MaterialTheme.typography.displayLarge.copy(fontSize = 52.sp),
            color = AlarmGold
        )

        Spacer(modifier = Modifier.height(72.dp))

        Button(
            onClick = onStop,
            shape = CircleShape,
            colors = ButtonDefaults.buttonColors(
                containerColor = AlarmStopRed,
                contentColor = Color.White
            ),
            modifier = Modifier
                .size(112.dp)
                .semantics { contentDescription = "إيقاف صوت الأذان" }
        ) {
            Icon(
                imageVector = Icons.Rounded.Stop,
                contentDescription = null,
                modifier = Modifier.size(56.dp)
            )
        }

        Spacer(modifier = Modifier.height(16.dp))

        Text(
            text = "إيقاف",
            style = MaterialTheme.typography.titleLarge,
            color = Color.White
        )
    }
}
