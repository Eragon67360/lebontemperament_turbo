pluginManagement {
    val flutterSdkPath = run {
        val properties = java.util.Properties()
        file("local.properties").inputStream().use { properties.load(it) }
        val flutterSdkPath = properties.getProperty("flutter.sdk")
        require(flutterSdkPath != null) { "flutter.sdk not set in local.properties" }
        flutterSdkPath
    }

    includeBuild("$flutterSdkPath/packages/flutter_tools/gradle")

    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

plugins {
    id("dev.flutter.flutter-plugin-loader") version "1.0.0"
    // flutter_local_notifications 23 and flutter_web_auth_2 6 compile against
    // API 37 and need Android Gradle plugin 9.1 or later (which needs Gradle
    // 9.3.1, see gradle-wrapper.properties). These are the versions of the
    // Flutter 3.47 app template, with the AGP patch release the notifications
    // plugin names.
    id("com.android.application") version "9.1.1" apply false
    // START: FlutterFire Configuration
    id("com.google.gms.google-services") version("4.4.4") apply false
    // END: FlutterFire Configuration
    // Still declared (not applied here): several plugins apply the Kotlin
    // Gradle plugin themselves, so the build opts out of AGP's built-in Kotlin
    // in gradle.properties and the Flutter Gradle plugin applies this one.
    id("org.jetbrains.kotlin.android") version "2.4.0" apply false
}

include(":app")
