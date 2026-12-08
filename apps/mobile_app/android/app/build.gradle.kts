import java.util.Properties

plugins {
    id("com.android.application")
    // START: FlutterFire Configuration
    id("com.google.gms.google-services")
    // END: FlutterFire Configuration
    // No Kotlin plugin here: with AGP 9 the Flutter Gradle plugin applies the
    // one declared in settings.gradle.kts (see gradle.properties).
    // The Flutter Gradle Plugin must be applied after the Android Gradle plugin.
    id("dev.flutter.flutter-gradle-plugin")
}

// Load key.properties for release signing (optional - falls back to debug if missing)
val keystorePropertiesFile = rootProject.file("key.properties")
val keystoreProperties = Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(keystorePropertiesFile.inputStream())
}
val hasValidReleaseSigning = keystorePropertiesFile.exists() &&
    rootProject.file(keystoreProperties["storeFile"] as String).exists()

android {
    namespace = "com.lebontemperament.app"
    // flutter_local_notifications 23 (androidx.core 1.19) must be compiled
    // against API 37; Flutter 3.47's default is 36. Only the compile SDK
    // moves: targetSdk stays on Flutter's value, so nothing changes at runtime.
    compileSdk = 37
    ndkVersion = "27.0.12077973"

    compileOptions {
        isCoreLibraryDesugaringEnabled = true
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }

    signingConfigs {
        create("release") {
            if (hasValidReleaseSigning) {
                keyAlias = keystoreProperties["keyAlias"] as String
                keyPassword = keystoreProperties["keyPassword"] as String
                storeFile = rootProject.file(keystoreProperties["storeFile"] as String)
                storePassword = keystoreProperties["storePassword"] as String
            }
        }
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "com.lebontemperament.app"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
        multiDexEnabled = true
    }

    buildTypes {
        release {
            signingConfig = if (hasValidReleaseSigning) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }

            // --- CHANGES START HERE ---
            // We ENABLE minification to solve the Google Play warning
            isMinifyEnabled = true
            isShrinkResources = true
            
            // This reads your proguard-rules.pro to prevent Supabase/Realtime breakage
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            // --- CHANGES END HERE ---
        }
        
        debug {
            // Enable debugging for real-time connections
            isDebuggable = true
            isMinifyEnabled = false
            isShrinkResources = false
        }
    }
}

// Kotlin 2.3 makes the old kotlinOptions.jvmTarget an error (#400).
kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_11
    }
}

flutter {
    source = "../.."
}

dependencies {
    // For AGP 7.4+
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
}
