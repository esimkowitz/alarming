import ActivityKit
import Foundation

struct BlockerAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable { var end: Date }
    var name: String
}
