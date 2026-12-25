// Only for testing the alarm rules without Android: `task test:kotlin`.
// The app builds these files through ../build.gradle.
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    kotlin("jvm") version "2.2.0"
}

repositories {
    mavenCentral()
}

dependencies {
    // The same version as in ../build.gradle
    implementation("com.google.code.gson:gson:2.13.2")
    testImplementation(kotlin("test"))
}

sourceSets {
    main { kotlin.setSrcDirs(listOf("../src/main/java/expo/modules/alarm/core")) }
    test { kotlin.setSrcDirs(listOf("src")) }
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

kotlin {
    compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
}

tasks.test {
    useJUnitPlatform()
    testLogging {
        events("failed")
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
    }
}
