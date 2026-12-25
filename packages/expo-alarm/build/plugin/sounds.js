"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.bundledSounds = bundledSounds;
const path = __importStar(require("path"));
/** Which file to bundle under which name, for both platforms. */
function bundledSounds({ sounds = [], soundAliases = {} }) {
    return [
        ...sounds.map((source) => ({ source, name: path.basename(source) })),
        ...Object.entries(soundAliases).map(([name, source]) => ({ source, name })),
    ];
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic291bmRzLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy9zb3VuZHMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFJQSxzQ0FLQztBQVRELDJDQUE2QjtBQUc3QixpRUFBaUU7QUFDakUsU0FBZ0IsYUFBYSxDQUFDLEVBQUUsTUFBTSxHQUFHLEVBQUUsRUFBRSxZQUFZLEdBQUcsRUFBRSxFQUF3QjtJQUNwRixPQUFPO1FBQ0wsR0FBRyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsTUFBTSxFQUFFLEVBQUUsQ0FBQyxDQUFDLEVBQUUsTUFBTSxFQUFFLElBQUksRUFBRSxJQUFJLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUMsQ0FBQztRQUNwRSxHQUFHLE1BQU0sQ0FBQyxPQUFPLENBQUMsWUFBWSxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQyxJQUFJLEVBQUUsTUFBTSxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUMsRUFBRSxNQUFNLEVBQUUsSUFBSSxFQUFFLENBQUMsQ0FBQztLQUM1RSxDQUFDO0FBQ0osQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCAqIGFzIHBhdGggZnJvbSAncGF0aCc7XG5pbXBvcnQgdHlwZSB7IEV4cG9BbGFybVBsdWdpblByb3BzIH0gZnJvbSAnLi93aXRoRXhwb0FsYXJtJztcblxuLyoqIFdoaWNoIGZpbGUgdG8gYnVuZGxlIHVuZGVyIHdoaWNoIG5hbWUsIGZvciBib3RoIHBsYXRmb3Jtcy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBidW5kbGVkU291bmRzKHsgc291bmRzID0gW10sIHNvdW5kQWxpYXNlcyA9IHt9IH06IEV4cG9BbGFybVBsdWdpblByb3BzKSB7XG4gIHJldHVybiBbXG4gICAgLi4uc291bmRzLm1hcCgoc291cmNlKSA9PiAoeyBzb3VyY2UsIG5hbWU6IHBhdGguYmFzZW5hbWUoc291cmNlKSB9KSksXG4gICAgLi4uT2JqZWN0LmVudHJpZXMoc291bmRBbGlhc2VzKS5tYXAoKFtuYW1lLCBzb3VyY2VdKSA9PiAoeyBzb3VyY2UsIG5hbWUgfSkpLFxuICBdO1xufVxuIl19