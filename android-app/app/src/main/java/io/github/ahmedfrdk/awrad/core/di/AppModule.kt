package io.github.ahmedfrdk.awrad.core.di

import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Context
import androidx.room.Room
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import io.github.ahmedfrdk.awrad.core.data.db.AwradDatabase
import io.github.ahmedfrdk.awrad.core.data.db.CustomReminderDao
import io.github.ahmedfrdk.awrad.core.data.db.ScheduledAlarmDao
import io.github.ahmedfrdk.awrad.domain.prayer.AdhanPlanBuilder
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerScheduleCalculator
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object AppModule {

    @Provides
    @Singleton
    fun provideDatabase(@ApplicationContext context: Context): AwradDatabase =
        Room.databaseBuilder(context, AwradDatabase::class.java, "awrad.db")
            .fallbackToDestructiveMigration(dropAllTables = true)
            .build()

    @Provides
    fun provideCustomReminderDao(db: AwradDatabase): CustomReminderDao = db.customReminderDao()

    @Provides
    fun provideScheduledAlarmDao(db: AwradDatabase): ScheduledAlarmDao = db.scheduledAlarmDao()

    @Provides
    fun provideQuranDao(db: AwradDatabase): io.github.ahmedfrdk.awrad.core.data.db.QuranDao = db.quranDao()

    @Provides
    fun provideAzkarDao(db: AwradDatabase): io.github.ahmedfrdk.awrad.core.data.db.AzkarDao = db.azkarDao()

    @Provides
    fun provideHadithDao(db: AwradDatabase): io.github.ahmedfrdk.awrad.core.data.db.HadithDao = db.hadithDao()

    @Provides
    @Singleton
    fun provideAlarmManager(@ApplicationContext context: Context): AlarmManager =
        context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    @Provides
    @Singleton
    fun provideNotificationManager(@ApplicationContext context: Context): NotificationManager =
        context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    @Provides
    @Singleton
    fun providePrayerScheduleCalculator(): PrayerScheduleCalculator = PrayerScheduleCalculator()

    @Provides
    @Singleton
    fun provideAdhanPlanBuilder(calculator: PrayerScheduleCalculator): AdhanPlanBuilder =
        AdhanPlanBuilder(calculator)
}
