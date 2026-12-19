package com.hanbit.common;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Where the server keeps its database, resolved once at startup so it no longer depends on the folder the
 * server was started from.
 *
 * <p>The folder is, in order of precedence: the {@code hanbit.data-dir} system property, the
 * {@code HANBIT_DATA_DIR} environment variable, or {@code ~/.hanbit}. {@link #prepare()} publishes the
 * resolved absolute path as the {@code hanbit.data-dir} system property, which {@code application.yml}
 * uses in the datasource URL.
 *
 * <p>Earlier versions stored the database in {@code ./data} relative to the working directory. On the
 * first start with the new location, an existing database found in {@code ./data} or {@code ./backend/data}
 * is copied over (the original is left in place), so a learner's saved progress carries across.
 */
public final class DataDirectory {

	private static final Logger log = LoggerFactory.getLogger(DataDirectory.class);

	/** H2's file for a database named {@code hanbit}. */
	static final String DB_FILE = "hanbit.mv.db";

	/** Where older versions put the database, relative to the working directory. */
	static final List<Path> LEGACY = List.of(Path.of("data", DB_FILE), Path.of("backend", "data", DB_FILE));

	private DataDirectory() {
	}

	/** Resolves the data folder, creates it, brings over a legacy database, and publishes the path. */
	public static Path prepare() {
		Path dir = resolve(System.getProperty("hanbit.data-dir"), System.getenv("HANBIT_DATA_DIR"),
				System.getProperty("user.home"));
		adoptLegacy(dir, Path.of("").toAbsolutePath());
		// Forward slashes keep the JDBC URL valid on Windows too.
		System.setProperty("hanbit.data-dir", dir.toString().replace('\\', '/'));
		log.info("Database folder: {}", dir);
		return dir;
	}

	/** The data folder from the property, else the environment variable, else {@code <home>/.hanbit}. */
	static Path resolve(String property, String env, String home) {
		String chosen = notBlank(property) ? property : notBlank(env) ? env : Path.of(home, ".hanbit").toString();
		return Path.of(chosen).toAbsolutePath().normalize();
	}

	/**
	 * Creates {@code dir} and, if it has no database yet, copies the first legacy database found under
	 * {@code workingDir}. Returns the copied file, or {@code null} if nothing was copied.
	 */
	static Path adoptLegacy(Path dir, Path workingDir) {
		try {
			Files.createDirectories(dir);
			Path target = dir.resolve(DB_FILE);
			if (Files.exists(target)) return null;
			for (Path legacy : LEGACY) {
				Path source = workingDir.resolve(legacy).normalize();
				if (Files.isRegularFile(source) && !source.equals(target)) {
					Files.copy(source, target, StandardCopyOption.COPY_ATTRIBUTES);
					log.info("Copied the existing database from {} to {}. The old file can be deleted.", source, target);
					return source;
				}
			}
			return null;
		} catch (IOException e) {
			throw new UncheckedIOException("Cannot prepare the data folder " + dir, e);
		}
	}

	private static boolean notBlank(String s) {
		return s != null && !s.isBlank();
	}
}
