Pod::Spec.new do |s|
  s.name           = 'ScreenTime'
  s.version        = '1.0.0'
  s.summary        = 'Κλείδωμα εφαρμογών με το Screen Time της Apple'
  s.license        = 'UNLICENSED'
  s.author         = 'askisi'
  s.homepage       = 'https://github.com/teo3670/tiktok-break'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
end
