package com.hanbit.content;

import java.time.Duration;
import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import tools.jackson.databind.JsonNode;

/**
 * Read-only course content.
 *
 * <ul>
 *   <li>{@code GET /api/content}: every collection in one response. The client loads this once at startup.</li>
 *   <li>{@code GET /api/content/{name}}: a single collection, e.g. {@code /api/content/grammar}.</li>
 * </ul>
 * Responses may be cached by the browser for 10 minutes; content only changes when the server is redeployed.
 */
@RestController
@RequestMapping("/api/content")
public class ContentController {

	private static final CacheControl CACHE = CacheControl.maxAge(Duration.ofMinutes(10)).cachePublic();

	private final ContentService content;

	public ContentController(ContentService content) {
		this.content = content;
	}

	@GetMapping
	public ResponseEntity<Map<String, JsonNode>> all() {
		return ResponseEntity.ok().cacheControl(CACHE).body(content.all());
	}

	@GetMapping("/{name}")
	public ResponseEntity<JsonNode> one(@PathVariable String name) {
		return content.collection(name)
				.map(node -> ResponseEntity.ok().cacheControl(CACHE).body(node))
				.orElseGet(() -> ResponseEntity.notFound().build());
	}
}
