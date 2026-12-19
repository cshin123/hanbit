package com.hanbit.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class DataDirectoryTest {

	@TempDir
	Path tmp;

	@Test
	void propertyBeatsEnvironmentBeatsHome() {
		Path home = tmp.resolve("home");
		assertThat(DataDirectory.resolve(tmp.resolve("p").toString(), tmp.resolve("e").toString(), home.toString()))
				.isEqualTo(tmp.resolve("p"));
		assertThat(DataDirectory.resolve(" ", tmp.resolve("e").toString(), home.toString())).isEqualTo(tmp.resolve("e"));
		assertThat(DataDirectory.resolve(null, null, home.toString())).isEqualTo(home.resolve(".hanbit"));
	}

	@Test
	void copiesALegacyDatabaseOnce() throws Exception {
		Path work = tmp.resolve("repo");
		Path legacy = work.resolve("backend/data/hanbit.mv.db");
		Files.createDirectories(legacy.getParent());
		Files.writeString(legacy, "old progress");
		Path dir = tmp.resolve("data");

		assertThat(DataDirectory.adoptLegacy(dir, work)).isEqualTo(legacy);
		assertThat(Files.readString(dir.resolve("hanbit.mv.db"))).isEqualTo("old progress");
		assertThat(legacy).exists(); // the original stays

		Files.writeString(legacy, "changed later");
		assertThat(DataDirectory.adoptLegacy(dir, work)).isNull(); // never overwrites
		assertThat(Files.readString(dir.resolve("hanbit.mv.db"))).isEqualTo("old progress");
	}

	@Test
	void prefersTheWorkingDirectorysOwnDataFolder() throws Exception {
		Path work = tmp.resolve("backend");
		Files.createDirectories(work.resolve("data"));
		Files.writeString(work.resolve("data/hanbit.mv.db"), "from ./data");
		Path dir = tmp.resolve("data-dir");

		DataDirectory.adoptLegacy(dir, work);
		assertThat(Files.readString(dir.resolve("hanbit.mv.db"))).isEqualTo("from ./data");
	}

	@Test
	void createsAnEmptyFolderWhenThereIsNothingToCopy() {
		Path dir = tmp.resolve("fresh");
		assertThat(DataDirectory.adoptLegacy(dir, tmp)).isNull();
		assertThat(dir).isDirectory();
	}
}
