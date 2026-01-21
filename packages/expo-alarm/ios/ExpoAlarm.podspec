require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'ExpoAlarm'
  s.version        = package['version']
  s.summary        = package['description']
  s.description    = "#{package['description']} - iOS implementation"
  s.license        = package['license']
  s.author         = { package['author'] => '' }
  s.homepage       = package['homepage']
  s.platforms      = { :ios => '26.0' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/esimkowitz/alarming.git', tag: "v#{package['version']}" }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.dependency 'EXNotifications'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }

  # Include all Swift files except the example app
  s.source_files = "*.swift"
  s.exclude_files = "expoalarm/**/*"

  # AlarmKit framework
  s.frameworks = 'AlarmKit'
end
