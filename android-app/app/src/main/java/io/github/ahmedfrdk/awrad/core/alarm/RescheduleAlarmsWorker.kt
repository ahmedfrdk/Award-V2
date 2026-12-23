package io.github.ahmedfrdk.awrad.core.alarm

import android.content.Context
import android.util.Log
import androidx.hilt.work.HiltWorker
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject

@HiltWorker
class RescheduleAlarmsWorker @AssistedInject constructor(
    @Assisted appContext: Context,
    @Assisted workerParams: WorkerParameters,
    private val scheduler: AdhanAlarmScheduler
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        return try {
            val count = scheduler.rescheduleRollingWindow()
            Log.d("RescheduleAlarmsWorker", "Periodic refresh ensured $count alarms")
            Result.success()
        } catch (e: Exception) {
            Log.e("RescheduleAlarmsWorker", "Failed periodic alarm refresh", e)
            Result.retry()
        }
    }
}
