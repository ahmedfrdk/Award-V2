package io.github.ahmedfrdk.awrad

import android.app.Application
import androidx.hilt.work.HiltWorkerFactory
import androidx.work.Configuration
import dagger.hilt.android.HiltAndroidApp
import io.github.ahmedfrdk.awrad.core.alarm.AdhanAlarmScheduler
import io.github.ahmedfrdk.awrad.core.alarm.NotificationChannels
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltAndroidApp
class AwradApplication : Application(), Configuration.Provider {

    @Inject lateinit var workerFactory: HiltWorkerFactory
    @Inject lateinit var alarmScheduler: AdhanAlarmScheduler

    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override val workManagerConfiguration: Configuration
        get() = Configuration.Builder()
            .setWorkerFactory(workerFactory)
            .build()

    override fun onCreate() {
        super.onCreate()
        NotificationChannels.ensureAll(this)
        val userManager = getSystemService(USER_SERVICE) as android.os.UserManager
        if (userManager.isUserUnlocked) {
            alarmScheduler.ensurePeriodicRefreshWork()
            appScope.launch {
                alarmScheduler.rescheduleRollingWindow()
            }
        } else {
            alarmScheduler.rescheduleFromDirectBoot()
        }
    }
}
