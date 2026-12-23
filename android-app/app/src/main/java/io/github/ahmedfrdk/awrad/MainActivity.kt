package io.github.ahmedfrdk.awrad

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import dagger.hilt.android.AndroidEntryPoint
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPrefs
import io.github.ahmedfrdk.awrad.ui.AwradApp
import io.github.ahmedfrdk.awrad.ui.theme.AwradTheme
import javax.inject.Inject

@AndroidEntryPoint
class MainActivity : ComponentActivity() {

    @Inject lateinit var prefsDataStore: UserPreferencesDataStore

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val prefs by prefsDataStore.prefsFlow.collectAsState(initial = UserPrefs())
            AwradTheme(
                themeMode = prefs.themeMode,
                fontScale = prefs.fontScale
            ) {
                AwradApp()
            }
        }
    }
}
